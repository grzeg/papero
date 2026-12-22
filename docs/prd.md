# PRD: Papero, MVP

Source: [shape-notes.md](shape-notes.md)
Date: 2026-12-03
Status: draft for review

This document describes what the product has to do. The choice of CMS, commerce engine, frontend and hosting is out of its scope. Amounts and numbers in examples are made up unless stated otherwise.

## 1. Goal

Papero is a workshop furniture shop and the company's web presence. The owner changes the content and the offer in a panel without help.

- Owner's goal: reach more customers than today. Current orders are irregular and come from the local county.
- Success measure: 10 paid orders a month from outside the county, within 6 months of launch. The numbers wait for the owner's confirmation (P1).
- Only orders delivered to an address outside the county count. Personal pickups, cancelled and fully returned orders do not count. Partially returned orders count as usual. The owner counts by hand; there is no report in the panel.
- Example: 14 paid orders, of which 8 delivered outside the county, 3 inside it, 3 picked up. 8 count towards the goal.

## 2. Users

| Who | What they need |
|---|---|
| Hobbyist (primary) | To know before buying whether the furniture will hold the load and fit, and to buy without an account |
| Small business (secondary) | To buy the same way and give invoice details |
| Owner | To run the offer, content and orders alone |

When the needs of the hobbyist and the business conflict, the hobbyist wins.

The hobbyist's problem is a hypothesis: they search in DIY stores and on Allegro or build furniture themselves, buy once every few years, and do not know whether a piece will hold the load and fit. It can be checked with the owner's current customers.

## 3. Main flow

1. The hobbyist arrives from Google or an ad at a category or a product.
2. They check dimensions, load capacity, photos, price, delivery cost and time.
3. They add the product to the cart.
4. They enter their details and choose delivery or personal pickup, without creating an account.
5. They pay online and get a confirmation mail.
6. The owner sees the order and ships the furniture or hands it over at pickup.

## 4. Requirements

Each requirement has a condition: how you can tell that it works. "Pickup" here always means the customer collecting the furniture.

### Catalogue and product

**W1. Catalogue and categories.** The customer browses products by category. 5 to 10 models at launch.
- Condition: a product added in the panel and allowed on sale appears in its category.

**W2. Product card.** Shows dimensions, load capacity, photos, gross price, delivery cost and time, an "in stock" or "made to order" mark, and whether the furniture needs assembly.
- Condition: all of this is visible before adding to the cart.

**W3. Incomplete products are blocked.** A product without dimensions or load capacity does not go on sale.
- Condition: such a product can be neither listed nor bought.

**W4. Stock of "in stock" products.** The shop keeps the unit count itself. A unit is reserved from the moment the order is placed.
- Condition: when two people order the last unit, only one succeeds.
- Condition: cancelling an order, after 48 hours without payment or by the owner, releases the unit.
- Condition: a returned unit does not go back on sale by itself. The owner adds it when the furniture is as new.

**W5. "Made to order" products.** They have no unit count. They have a lead time.
- Condition: the card shows the lead time set in the panel.

### Cart and order

**W6. Buying without an account.**
- Condition: the customer gets from the product card to payment without registering.

**W7. Delivery cost.** Every product has a class: parcel or pallet. An order pays once, for the most expensive class in the cart.
- Condition: a cabinet 400 PLN (parcel 30 PLN) + a table 1500 PLN (pallet 200 PLN) = 2100 PLN.

**W8. Personal pickup.** Costs 0 PLN and is paid online in advance.
- Condition: the same cart costs 1900 PLN with pickup.
- Condition: the shop then does not ask for an address. Name, mail and phone are enough, plus the W11 data for an invoice.

**W9. Two unit limits.** The lower one applies to delivery. The higher one applies to the whole order, whatever the delivery method. The owner will provide the numbers (P3).
- Condition: with a delivery limit of 3, a cart with 5 tables cannot proceed to payment with delivery. The customer sees "write to us or choose personal pickup".
- Condition: the same cart with pickup goes through, 5 × 1500 = 7500 PLN, as long as it fits the higher limit and the "in stock" count.
- Condition: a cart above the higher limit cannot proceed to payment with any method.

**W10. Mixed cart.** One shipment, when everything is ready.
- Condition: an "in stock" cabinet and a table with a 14 day lead time show 14 days for the whole order.

**W11. Invoice data.** The customer can tick "I want an invoice" and give the NIP (Polish tax ID) and company name. The owner issues the document outside Papero.
- Condition: a NIP with a wrong format or check digit stops the order until corrected.
- Condition: the owner sees the NIP and company name on the order.

### Payment and states

**W12. Online payment.** The customer pays everything in advance. An order is paid only after the payment provider confirms it.
- Condition: the customer's return to the site alone does not change the state to "paid".
- Condition: a double confirmation of the same payment gives one paid order.
- Condition: after closing the payment window the order stays "new" and the customer gets a payment link.
- Condition: the payment link stops working once the order is cancelled.
- Condition: a payment that arrives after cancellation does not bring the order back, even when the unit is free. The customer gets a mail and a full refund, and the owner sees "refund due".

**W13. Order states.**

| Method | States |
|---|---|
| Delivery | new → paid → shipped → completed |
| Personal pickup | new → paid → ready for pickup → completed |
| Both | aside: cancelled and returned |

- Condition: an order without a confirmed payment cannot be marked "shipped" or "ready for pickup".
- Condition: an order unpaid for 48 hours becomes "cancelled".
- Condition: the owner clicks "completed": for delivery after it arrives, with the delivery date; for pickup at handover.
- "Completed" does not end the customer's right to return and complain.

**W13a. Cancelling a paid order.** The owner does it in the panel, only before shipping or handover. The customer asks by mail, phone or the W16 form. Then the refund applies.
- Condition: a "shipped" order cannot be cancelled.

**W13b. Refund.** The owner refunds the money in the payment provider's panel and marks "refund done" in Papero.
- Condition: the order list shows "refund due" until the owner marks it.

**W14. Fixed order price.**
- Condition: changing a product price after purchase does not change the placed order.

**W15. Mails.** The customer gets an order confirmation, then a "shipped" mail with a tracking link or a "ready for pickup" mail. They also get a late payment mail (W12).
- Condition: each mail arrives at the right event. The order link is hard to guess.

### Returns

**W16. Withdrawal form.** Works without an account.
- Condition: the customer submits a withdrawal on the shop site and the owner sees it.
- Condition: the form works in every state of a paid order, also before shipping. The owner judges whether the deadline has passed.
- The shape of the form waits for the lawyer (P7).

Return rules, to be checked by a lawyer (P6):

- A consumer has 14 days from receipt, without giving a reason.
- The shop refunds the price and the cost of the cheapest standard delivery offered.
- The customer pays for sending it back if the shop told them so beforehand.
- The shop may hold the refund until it gets the furniture or proof of sending.
- Example for a 2100 PLN order: everything = 2100 PLN, the cabinet alone = 400 PLN, the table alone = 1500 PLN plus a share of delivery to be decided.

**W16a. Partial return.** The "returned" state applies only when everything came back. For a part, the order keeps its state and the return is recorded on the line: what, how many units and what amount.
- Condition: after returning the cabinet from a 2100 PLN order the order stays "completed" and the cabinet shows "returned, 400 PLN".

**W16b. Complaints.** The customer writes to the address on the "Returns and complaints" page, giving the order number, a description and photos. There is no form.
- Condition: the owner adds a note to the order with the date received and the outcome. The state does not change.
- The response deadline and scope of liability wait for the lawyer (P6).

### Owner panel

**W17. Offer and content.** The owner changes products, prices, stock, delivery classes and rates, both unit limits and page content.
- Condition: they make each of these changes without the developer's help and it shows in the shop.

**W18. Orders.** The owner sees the order list, changes states, enters the shipment number and tracking link, and adds notes.
- Condition: a paid order is on the list with customer data, products, amount and delivery method.

### Pages and SEO

**W19. Pages.** Contact, terms, privacy, "Returns and complaints" and "About us".
- Condition: every page of the shop links to each of them. A lawyer checked the legal text.

**W20. SEO basics.**
- Condition: a search engine can index categories and products, and each such page has its own address, title and description.

**W20a. Where the customer came from.** The order has an optional field "How did you hear about us?": Google, ad, recommendation, other. The shop uses no tracking cookies.
- Condition: an order goes through without an answer, and a given answer is visible on the order.

## 5. Access and data

**W21. Two roles.** A customer without an account buys and sees only their own order. The owner runs the offer, content and orders.
- Condition: without owner access, neither the panel nor someone else's order can be opened.

**W22. Data protection.** Name, address, phone, mail and order history must not leak. The shop does not store card data; the payment provider does.
- Condition: there are no card numbers in the shop's data.

**W23. Correct data.** Price, delivery cost, payment amount, load capacity and dimensions must not be wrong.
- Condition: the payment amount equals the order amount. Another amount does not give the "paid" state.
- The owner provides load capacity from manufacturer data or a test. The capacity of components is not the capacity of the whole piece.

Outside the product: a data processing agreement between the owner and the developer. Real orders are not shown in the portfolio.

## 6. Out of MVP scope

- Campaigns in Papero, a blog and discount codes. Paid ads start with the MVP but outside Papero.
- Customer accounts, order history in an account and reviews.
- Quotes and wholesale prices for businesses.
- A configurator: made-to-measure furniture and a 3D planner.
- Selling abroad. Poland only, in Polish, in złoty.
- Integrations with Allegro, a warehouse and accounting.
- Courier integration. The first candidate after the MVP, once the courier and rates are known and manual shipping gets tiring.
- Refunds from the Papero panel, a complaint form, a goal report and tracking cookies.
- Assembly at the customer's.
- Assembly instructions on the site (PDF). They are printed in the parcel.
- Deposits and cash on delivery.
- Issuing invoices in Papero.

## 7. Constraints

- Headless CMS (from README).
- A project for a real client and also the author's portfolio.

## 8. Risks

1. The hobbyist's problem is a hypothesis, and we know little about delivery, lead times and product data.
2. Photos, dimensions and load capacity may be missing, and without them the catalogue will be empty.
3. Traffic depends on Google and paid ads. A hobbyist buys rarely, so new people must be reached all the time.
4. A wrong delivery rate or a damaged pallet eats the profit.
5. In law the owner may be the manufacturer and be liable for load capacity, instructions and documents (GPSR).
6. Badly assembled furniture may not hold the stated load.
7. A customer may return made-to-order furniture.
8. Full payment up front with a long wait may put people off.
9. The shop depends on the payment provider and the courier. The courier may refuse large furniture.
10. Manual invoices mean work and a risk of mistakes.
11. The portfolio tempts adding things the owner does not need.
12. The owner may miss a refund, a complaint in the inbox or a parcel status, because it is all manual.
13. Without purchase tracking, ads are only judged roughly.
14. Returns, GDPR, terms and VAT need a lawyer and an accountant.

## 9. Open questions

### From the notes, blocking the shop launch

- **P2.** Are there photos, dimensions and load capacity for every product? (owner)
- **P3.** What are the parcel weights and sizes, rates and both unit limits, and does the courier take this furniture? (owner)
- **P4.** How many days pass between order and shipping? (owner)
- **P5.** Where and when does the customer pick up the furniture? (owner)
- **P6.** Are the return rules correct, including partial delivery refund, made-to-order furniture, sole traders, deduction for wear and withdrawal before shipping? What are the complaint deadlines and rules? Is cookie information needed, e.g. because of the payment provider? (lawyer)
- **P7.** How did Poland implement the withdrawal function (directive 2023/2673)? Unverified. (lawyer)
- **P8.** Is the owner a manufacturer under GPSR and what must they have? (lawyer)
- **P9.** Is the owner a VAT payer and what applies to them: KSeF, cash register? (accountant)

### From the notes, blocking nothing

- **P1.** Does the owner confirm the goal of 10 orders a month, and can they produce that many?
- **P10.** When does a hobbyist look for furniture?
- **P11.** Who runs the paid ads, where and on what budget?
- **P12.** How many orders a month are there today?
- **P13.** Do 48 hours for payment suit the owner?
- **P14.** Does anyone besides the owner need access?
