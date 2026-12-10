import { useMemo, useState } from "react";
import { BadgePercent, Calculator } from "lucide-react";
import { calculateInvestment, formatPkr } from "../services/propertyTools.js";

const initialInvestment = {
  purchasePrice: "25000000",
  monthlyRent: "180000",
  annualMaintenance: "240000",
  additionalAnnualExpenses: "120000"
};

function ResultsCard({ label, value, note, icon: Icon }) {
  return (
    <article className="tool-result-card">
      <span className="tool-result-icon"><Icon size={18} /></span>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export default function PropertyTools() {
  const [investment, setInvestment] = useState(initialInvestment);
  const results = useMemo(() => calculateInvestment(investment), [investment]);

  function updateInvestment(event) {
    const { name, value } = event.target;
    setInvestment((current) => ({ ...current, [name]: value }));
  }

  return (
    <section id="investment-planner" className="content-width tools-content tools-content-embedded">
      <div className="tool-section-heading">
        <span className="tool-section-icon tool-section-icon-green"><Calculator size={19} /></span>
        <div><span className="eyebrow">INVESTMENT PLANNER</span><h2>Calculate a property's return.</h2>
          <p>Update any input to recalculate annual income, yield, expenses, ROI and payback time.</p></div>
      </div>
      <div className="investment-layout">
        <form className="investment-inputs" onSubmit={(event) => event.preventDefault()}>
          <label>Property purchase price (PKR)<input name="purchasePrice" type="number" min="0" step="1000" value={investment.purchasePrice} onChange={updateInvestment} /></label>
          <label>Monthly rental income (PKR)<input name="monthlyRent" type="number" min="0" step="1000" value={investment.monthlyRent} onChange={updateInvestment} /></label>
          <label>Annual maintenance (PKR)<input name="annualMaintenance" type="number" min="0" step="1000" value={investment.annualMaintenance} onChange={updateInvestment} /></label>
          <label>Additional yearly expenses (PKR)<input name="additionalAnnualExpenses" type="number" min="0" step="1000" value={investment.additionalAnnualExpenses} onChange={updateInvestment} /></label>
          <p className="tool-disclaimer">Estimates use the values entered and exclude taxes, financing and property appreciation.</p>
        </form>
        <div className="investment-results" aria-live="polite">
          <ResultsCard label="Annual rental income" value={formatPkr(results.annualRentalIncome)} note="Monthly rent × 12" icon={Calculator} />
          <ResultsCard label="Annual rental yield" value={`${results.rentalYield.toFixed(2)}%`} note="Annual rent ÷ purchase price" icon={BadgePercent} />
          <ResultsCard label="Annual expenses" value={formatPkr(results.annualExpenses)} note="Maintenance + other expenses" icon={Calculator} />
          <ResultsCard label="Net annual rental income" value={formatPkr(results.netAnnualIncome)} note="Annual rent − annual expenses" icon={Calculator} />
          <ResultsCard label="Estimated annual ROI" value={`${results.roi.toFixed(2)}%`} note="Net income ÷ purchase price" icon={BadgePercent} />
          <ResultsCard label="Estimated payback period" value={results.paybackYears ? `${results.paybackYears.toFixed(1)} years` : "Not available"} note={results.paybackYears ? "Purchase price ÷ net annual income" : "Net income must be positive"} icon={Calculator} />
        </div>
      </div>
    </section>
  );
}
