export function minimumPermittedBid(auction) {
  return auction.currentHighestBid > 0
    ? auction.currentHighestBid + auction.minimumIncrement
    : auction.startingPrice;
}

export function auctionStatusAt(auction, now = new Date()) {
  if (["closed", "cancelled"].includes(auction.status)) return auction.status;
  if (new Date(auction.closesAt) <= now) return "closed";
  if (new Date(auction.startsAt) > now) return "scheduled";
  return "live";
}
