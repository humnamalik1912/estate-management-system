import mongoose from "mongoose";
import MovingPlan from "../models/MovingPlan.js";
import { recordAudit } from "../services/audit.js";

const EXPENSE_CATEGORIES = ["packing", "transport", "utilities", "other"];
const MAX_AMOUNT = 2000000000;

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function normalizePlan(body) {
  const title = cleanText(body?.title, 120);
  const movingDate = typeof body?.movingDate === "string" ? body.movingDate : "";
  const origin = cleanText(body?.origin, 160);
  const destination = cleanText(body?.destination, 160);
  const notes = cleanText(body?.notes, 2000);
  const expenses = body?.estimatedExpenses;
  const checklist = body?.checklist;
  const date = new Date(`${movingDate}T00:00:00.000Z`);

  if (title.length < 3 || origin.length < 2 || destination.length < 2
    || !/^\d{4}-\d{2}-\d{2}$/.test(movingDate)
    || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== movingDate
    || !expenses || typeof expenses !== "object" || Array.isArray(expenses)
    || !Array.isArray(checklist) || checklist.length > 50) {
    return null;
  }

  const estimatedExpenses = {};
  for (const category of EXPENSE_CATEGORIES) {
    const amount = Number(expenses[category] ?? 0);
    if (!Number.isFinite(amount) || amount < 0 || amount > MAX_AMOUNT) return null;
    estimatedExpenses[category] = amount;
  }
  const normalizedChecklist = [];
  for (const task of checklist) {
    const taskTitle = cleanText(task?.title, 160);
    if (!taskTitle || typeof task?.completed !== "boolean") return null;
    const normalizedTask = { title: taskTitle, completed: task.completed };
    if (mongoose.isValidObjectId(task?._id)) normalizedTask._id = task._id;
    normalizedChecklist.push(normalizedTask);
  }
  return { title, movingDate, origin, destination, estimatedExpenses, checklist: normalizedChecklist, notes };
}

export async function listMovingPlans(req, res, next) {
  try {
    const plans = await MovingPlan.find({ userId: req.user.id }).sort({ movingDate: 1, createdAt: -1 });
    return res.json(plans);
  } catch (error) {
    return next(error);
  }
}

export async function createMovingPlan(req, res, next) {
  try {
    const planDetails = normalizePlan(req.body);
    if (!planDetails) return res.status(400).json({ error: "Enter a valid plan, date, expense breakdown, and checklist" });
    const plan = await MovingPlan.create({ ...planDetails, userId: req.user.id });
    await recordAudit(req.user.id, "moving-plan.created", "moving-plan", plan._id);
    return res.status(201).json({ plan });
  } catch (error) {
    return next(error);
  }
}

export async function updateMovingPlan(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Moving plan not found" });
    const planDetails = normalizePlan(req.body);
    if (!planDetails) return res.status(400).json({ error: "Enter a valid plan, date, expense breakdown, and checklist" });
    const plan = await MovingPlan.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: planDetails },
      { new: true, runValidators: true },
    );
    if (!plan) return res.status(404).json({ error: "Moving plan not found" });
    await recordAudit(req.user.id, "moving-plan.updated", "moving-plan", plan._id);
    return res.json({ plan });
  } catch (error) {
    return next(error);
  }
}

export async function deleteMovingPlan(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Moving plan not found" });
    const plan = await MovingPlan.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!plan) return res.status(404).json({ error: "Moving plan not found" });
    await recordAudit(req.user.id, "moving-plan.deleted", "moving-plan", plan._id);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}
