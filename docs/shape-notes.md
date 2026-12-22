# Shape notes: Papero

Source: README.md
Date: 2026-12-02, extended 2026-12-03

## Summary

Papero is for a business owner who wants to sell workshop furniture online, and for their customers: mainly hobbyists and, secondly, small businesses. Today the owner has no place online where they can show the brand, run the offer and take orders themselves (hypothesis). Papero combines a shop (catalogue, cart, orders) with the company's web presence, and the owner changes content and offer in a panel.

## User

- Primary user: a hobbyist fitting out a garage or home workshop.
- Secondary user: a small business, e.g. a mechanic or a carpenter. Buys the same way as the hobbyist.
- When needs conflict, the hobbyist wins.
- The shop owner runs the offer and handles orders. They have a registered business.
- Today the owner has irregular orders from the county, from hobbyists and businesses.
- Owner's goal: reach more customers. Measure: 10 paid orders a month from outside the county, within 6 months of launch (numbers to be confirmed with the owner).
- The moment a hobbyist reaches for Papero: not established, see Open questions.

## Problem

All of this is a hypothesis. It can be checked with the owner's current customers.

- Today the hobbyist searches in DIY stores and on Allegro or builds furniture themselves.
- Buys rarely, once every few years.
- Does not know whether the furniture will hold the load and fit.

## Main flow

1. The hobbyist arrives from Google or an ad at a category or a product.
2. They check dimensions, load capacity, photos, price, delivery cost and time.
3. They add the product to the cart.
4. They enter their details and choose delivery or personal pickup, without creating an account.
5. They pay online and get a confirmation mail.
6. The owner sees the order and ships the furniture or hands it over at pickup.

## MVP scope

- Product catalogue and categories. 5 to 10 models at launch.
- Product card: dimensions, load capacity, photos, price, delivery cost and time, "in stock" or "made to order" mark, whether the furniture needs assembly.
- Cart and order without an account, with an "I want an invoice" field (NIP and company name).
- Online payment, delivery and personal pickup.
- Order confirmation mail and "shipped" (with tracking link), "ready for pickup" and late payment mails.
- Owner panel: offer, content, order list and handling.
- SEO basics.
- Pages: contact, terms, privacy, returns.

Deliberate exceptions to the "does the flow work without it" test:

- An "About us" page: builds trust in an unknown brand.
- A withdrawal form without an account: because of the law, to be confirmed with a lawyer.

## Non-goals

- Campaigns in Papero, a blog and discount codes. Paid ads start with the MVP but are run outside Papero.
- Customer accounts, order history in an account and reviews.
- Quotes and wholesale prices for businesses.
- A configurator: made-to-measure furniture and a 3D planner.
- Selling abroad. Poland only, in Polish, in złoty.
- Courier integration. The first candidate after the MVP.
- Tracking cookies, a complaint form and refunds from the Papero panel.
- Integrations with Allegro, a warehouse and accounting. The shop keeps the "in stock" count itself.
- Assembly service at the customer's.
- Assembly instructions on the site (PDF). They are printed in the parcel.
- Deposits.
- Cash on delivery.
- Issuing invoices in Papero.

## Business rules

Amounts in examples are made up.

### Products and stock

- The owner builds the furniture, partly from ready-made parts.
- Each product is either "in stock" (with a unit count) or "made to order" (with a lead time).
- An "in stock" unit is reserved from the moment of ordering. Cancellation after 48 hours releases it.
- Example: 1 cabinet left in stock. Anna orders it with a made-to-order table (14 days). The cabinet leaves the offer and everything ships after 14 days. No payment within 48 hours: the cabinet comes back.

### Delivery

- Each product has a delivery class: parcel or pallet.
- Personal pickup costs 0 PLN and is also paid online in advance.
- Mixed cart: one shipment, when everything is ready.
- Furniture travels in parts where possible, with printed instructions in the parcel.
- An order pays for delivery once, by the most expensive class in the cart.
- The delivery cost is visible on the product card.
- There are two unit limits: a lower one for delivery and a higher one for the whole order. Above the lower one the customer writes to the shop or chooses pickup.
- For personal pickup the shop does not ask for an address.
- Example: cabinet 400 PLN (delivery 30 PLN) + table 1500 PLN (delivery 200 PLN) = 1900 + 200 = 2100 PLN. With pickup: 1900 PLN.

### Order and payment

- States with delivery: new → paid → shipped → completed.
- States with personal pickup: new → paid → ready for pickup → completed.
- Aside in both: cancelled and returned.
- On "ready for pickup" the customer gets a mail. After pickup the owner clicks "completed".
- The customer pays everything in advance.
- Shipping starts only after the payment provider confirms the payment. The customer's return to the site proves nothing.
- The customer closes the payment window: the order stays new and the customer gets a payment link.
- No payment within 48 hours: the order is cancelled.
- A late payment is returned in full and the order stays cancelled.
- The owner cancels a paid order, only before shipping or handover.
- The owner returns money in the payment provider's panel. The list shows "refund due" until they mark it.
- The owner enters the shipment number and link. They click "completed" after delivery, with the date, or at handover.
- The provider confirms the same payment twice: still one paid order.
- The owner changes a price after purchase: the order keeps the old price.

### Returns

To be checked by a lawyer.

- A consumer has 14 days from receipt to withdraw, without giving a reason.
- The shop refunds the price and the cost of the cheapest standard delivery offered.
- The customer pays for sending it back if the shop told them so beforehand.
- The shop may hold the refund until it gets the furniture or proof of sending.
- Example for a 2100 PLN order: full return = 2100 PLN, cabinet only = 400 PLN, table only = 1500 PLN plus a share of delivery to be decided.

- "Returned" applies only to a full return. A partial one is recorded on the line.
- A returned unit goes back to the offer manually.
- Complaints go by mail. The owner adds a note with the date and outcome to the order.

### Ads and goal

- The "How did you hear about us?" field on the order is optional.
- Only delivery outside the county counts towards the goal, without cancelled and fully returned orders.

### Invoices

- The owner issues the document in their accounting software, outside Papero.
- The customer sees the gross price, VAT included.
- The shop checks the NIP format and check digit. A wrong NIP stops the order until corrected.
- Example at 23% VAT: 1500 PLN gross = 1219.51 PLN net + 280.49 PLN VAT.

### Access and data

- A customer (without an account) can buy and get mail about their order.
- The owner changes offer and content, sees and handles orders.
- Must never be wrong: price, delivery cost, payment amount, load capacity, dimensions.
- The owner provides load capacity from manufacturer data or a test. The capacity of components alone is not the capacity of the whole piece.
- Without load capacity and dimensions a product does not go on sale.
- Must not leak: name, address, phone, mail, order history.
- The shop does not store card data; the payment provider does.
- The order link in mails must be hard to guess.
- The developer's access to customer data has to be agreed with the owner in writing (data processing agreement).
- Real orders are not shown in the portfolio.

## Constraints

- Headless CMS (from README). The choice of CMS and commerce engine is open.
- A project for a real client and also the author's portfolio (from README).

## Risks

1. Most important: the hobbyist's problem is still a hypothesis, and we know little about delivery, lead times and the owner's product data. The answers may change the rest.
2. There may be no photos, dimensions or load capacity, and without dimensions and load capacity a product does not go on sale.
3. Without Allegro the shop lives off Google and paid ads. Google takes time and ads cost money. A hobbyist buys rarely, so new people must be reached all the time.
4. A wrong delivery rate or a damaged pallet eats the profit.
5. Returns, GDPR, terms, product safety (GPSR) and VAT need a lawyer and an accountant.
6. The shop stops when the payment provider stops. The courier may refuse large furniture.
7. The portfolio tempts adding flashy things the owner does not need.
8. A manual invoice for every order means work and a risk of mistakes.
9. Someone who assembles furniture and sells it under their own brand may in law be the manufacturer, liable for load capacity and documents (GPSR).
10. Badly assembled furniture may not hold the stated load. An error in the instructions may be blamed on the seller.
11. A customer may return made-to-order furniture. A fixed catalogue model is probably not an exception to the right of return.
12. Full payment up front with a long wait may put people off.

## Open questions

Blocking the PRD: None

Not blocking the PRD:

- Does the owner have photos, dimensions and load capacity for every product? Without dimensions and load capacity a product does not go on sale. Does not block the PRD, but blocks the launch.
- What are the parcel weights and sizes, rates and both unit limits, and does the courier take this furniture? The delivery rule is settled, the numbers are missing. Does not block the PRD, but blocks the launch.
- How many days pass between order and shipping? The product card must say. Does not block the PRD, but blocks the launch.
- Where and when does the customer pick up furniture? The customer must know before buying. Does not block the PRD, but blocks the launch.
- Is the owner a manufacturer under GPSR and what must they have: tests, documents, instruction content? A question for a lawyer. Does not block the PRD, but blocks the launch.
- Does the owner confirm the goal of 10 orders a month within 6 months of launch, and can they produce that many? The numbers are ours. Not blocking.
- When does a hobbyist look for furniture? Helps choose content and SEO. Not blocking.
- Who runs the paid ads, where and on what budget? Early traffic depends on it. Not blocking.
- Does a lawyer confirm the return rules, including partial delivery refund, made-to-order furniture, sole traders, deduction for wear, withdrawal before shipping, complaints and cookie information? Affects the terms. Does not block the PRD, but blocks the launch.
- How did Poland implement the withdrawal function (directive 2023/2673, applied from 19 June 2026)? Decides the shape of the form. Unverified. Does not block the PRD, but blocks the launch.
- Is the owner a VAT payer and what applies to them: KSeF, cash register? Affects prices and documents. A question for an accountant. Does not block the PRD, but blocks the launch.
- How many orders a month are there today? We only know they are irregular. Will show whether manual invoices are enough. Not blocking.
- Do 48 hours for payment suit the owner? It is a guess. Not blocking.
- Does anyone besides the owner, e.g. an employee, need access? For now we assume not. Not blocking.
- The choice of CMS, commerce engine, frontend and hosting (from README)? A technical decision, outside these notes. Not blocking.
