# Degepe Social Marketplace — Bidding Engine & Ranking Algorithm

## 1. Constants (Authoritative Integer USD Cents)

- `MIN_INITIAL_BID_USD_CENTS = 100` (`$1.00`)
- `MIN_BID_INCREMENT_USD_CENTS = 100` (`$1.00`)

## 2. Four Independent Competitions

| Competition | Boundary Rule (UTC) | Resets? |
| --- | --- | --- |
| `DAILY` | `00:00:00.000Z` to `23:59:59.999Z` | Every UTC day |
| `WEEKLY` | Monday `00:00:00.000Z` to Sunday `23:59:59.999Z` | Every Monday UTC |
| `MONTHLY` | 1st of month `00:00:00.000Z` to last second of month `23:59:59.999Z` | Every UTC month |
| `ALL_TIME` | Open-ended (`endsAt = null`) | Never |

**Strict Independence Rule**: Each competition maintains its own balance per listing. A `$50` Daily bid contributes `$0` to Weekly, Monthly, or All-Time.

## 3. Required Amount Calculation

Given:
- `currentBidCents`: Listing's current confirmed bid in this competition period (`0` if not yet entered).
- `desiredTotalBidCents`: User's desired total bid in this competition period.
- `targetRankBidCents` (optional): Current confirmed bid of the competitor holding the desired rank.

Rules:
1. If `currentBidCents === 0`:
   - `minimumTotal = MIN_INITIAL_BID_USD_CENTS` (`100`).
2. If `currentBidCents > 0`:
   - `minimumTotal = currentBidCents + MIN_BID_INCREMENT_USD_CENTS` (`currentBidCents + 100`).
3. If overtaking a competitor with bid `R`:
   - `requiredToOvertake = R + MIN_BID_INCREMENT_USD_CENTS` (`R + 100`).
   - User pays only `additionalRequired = requiredToOvertake - currentBidCents`.
4. Never allow `additionalRequired < 100` cents.
5. Never allow currency rounding to reduce the required USD cent increment.

## 4. Deterministic Ranking Tie-Breaker

1. `currentBidUsdCents` **DESC**
2. `firstConfirmedPaymentAt` **ASC** (earliest confirmed payment wins a tie)
3. `id` **ASC** (stable UUID lexical order as final deterministic tie-breaker)

## 5. Concurrency & Finalization

Inside a single database transaction:
1. Lock the `competition_entries` row (`SELECT ... FOR UPDATE`).
2. Check `payment_events` for replay (`UNIQUE (provider, provider_event_id)`).
3. Verify reconciled USD cents `>= quote.usdAmountCents`.
4. Append immutable credit to `financial_ledger`.
5. Insert `bids` and `bid_transactions`.
6. Update `competition_entries.current_bid_usd_cents`.
7. Mark `payment_orders.status = SUCCEEDED`.
8. Emit realtime ranking update event after commit.
