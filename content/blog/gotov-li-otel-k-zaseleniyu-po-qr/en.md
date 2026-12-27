---
title: "Is your hotel ready for digital QR-code check-in in Russia?"
description: "Russian hotels and accommodation providers must accept digital identity information via MAX according to a phased schedule. A front-desk checklist and a practical example using TravelLine."
date: 2026-12-27
dateModified: 2026-12-27
slug: gotov-li-otel-k-zaseleniyu-po-qr
category: marketing
tags:
  - hotels
  - TravelLine
  - technology
  - check-in
relatedService: /for-hotels
cover: site-cover.jpg
siteImages: ["checkin-en.jpg"]
llmsSummary: "Russian Government Resolution No. 674 of June 2, 2026 requires accommodation providers with more than 50 rooms to accept digital identity information via MAX from September 1, 2026, and those with 50 rooms or fewer from September 1, 2028. TravelLine separates importing document details into the guest record from verifying identity."
---

A guest arrives at a hotel in Russia without a physical passport but can present a digital ID in MAX. Can the receptionist complete the check-in, rather than simply transfer the details into a booking record?

TravelLine's guidance describes two separate steps: entering document information into the property management system and verifying the guest's identity.

## When digital check-in becomes mandatory

Russian Government Resolution No. 674 of June 2, 2026 amended the hotel service rules. Rospotrebnadzor, Russia's consumer protection authority, explains when accommodation providers must accept identity document information for Russian citizens through MAX:

- **More than 50 rooms:** September 1, 2026.
- **50 rooms or fewer:** September 1, 2028.

The obligation concerns offering this identity verification option, not requiring all guests to install an app or abandoning physical documents. Check the rules that apply to your property and its management system.

## What TravelLine supports

TL Extranet version 2.49.2 and later can scan the QR code for a passport or birth certificate in MAX digital ID. The receptionist opens the relevant booking, selects the digital passport scan option, checks the imported details and saves them.

TL: WebPMS also supports scanning with compatible hardware. TravelLine warns that digital document data can overwrite details previously entered manually, so check the fields before saving.

However, completing a guest record **does not by itself verify identity**. If the guest does not have the original document, TravelLine describes a separate delegated verification step using Goskan on behalf of the accommodation provider. The employee needs appropriate access and a machine-readable power of attorney; the guest generates a different code through the confirmation action.

<figure>
<img src="https://vlasdobry.ru/blog/gotov-li-otel-k-zaseleniyu-po-qr/checkin-en.jpg" alt="Two separate steps in QR-code check-in: document details and identity verification">
<figcaption>Based on TravelLine's guidance: importing information and verifying identity are separate steps.</figcaption>
</figure>

## Front-desk checklist

1. Confirm the property type and room inventory to identify the applicable deadline.
2. Check the mobile app version, scanner compatibility and camera access on the work device.
3. Establish which staff are authorized to verify identity, how they select the organization's account and how backup staffing works.
4. Use an authorized training scenario to practise unreadable codes and discrepancies. Do not retain guest QR codes or documents in unrelated files or messaging apps.
5. Once the process works, add a short note to booking confirmations about the digital check-in option and preparing a digital ID. Keep the physical document option available.

Test the process before a real guest arrives. Measure actual check-in duration before making claims about saving guests time.

**Sources:** [Rospotrebnadzor's explanation of the deadlines](https://zpp.rospotrebnadzor.ru/news/federal/593870), [its guidance on applying the rules](https://zpp.rospotrebnadzor.ru/news/federal/593917), [TravelLine's digital check-in guide](https://www.travelline.ru/support/knowledge-base/zaselenie-gostey-po-qr-kodu-tsifrovogo-dokumenta-iz-prilozheniya-max/) and [TL Extranet instructions](https://www.travelline.ru/support/knowledge-base/kak-skanirovat-qr-kod-maks-v-mobilnom-prilozhenii-tl-extranet/).
