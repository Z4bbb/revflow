# Demo script

A walkthrough of about four minutes, to record or to give live.

## Before you start

1. Start Docker Desktop, then `docker compose up -d` and, in `frontend`, `npm run dev`.
2. Open four tabs: the website, the dashboard (signed in), the HubSpot test account's deals, and the Slack channel.
3. Send one practice request, so that you know everything answers. Use a different message from the one below, or the demo itself will count as a duplicate.
4. **Hide what should not be seen:** other browser tabs, bookmarks, notifications, your HubSpot account name and email address, and other Slack channels. Never show n8n's credential screens or `.env`.
5. Sign in to the dashboard before recording, so that the password is not in the video.

**Use this request.** The person is invented. Expected score: 98, high (30 + 25 + 20 + 15 + 8), if the AI answers bulk order and ready to buy.

| Field | Value |
|---|---|
| What should we quote for? | We need 40 desks and 40 office chairs for our second floor. The budget is approved. Please send a quote this week so we can order. |
| Kind of request | Leave empty |
| Budget | $20,000 or more |
| When | Within 30 days |
| Name | Jordan Reyes |
| Email | `jordan.reyes@example.com` |
| Company | Lakeside Accounting |
| Company size | 51 to 200 |

If you rehearse with the same text within 24 hours, change the email address before recording.

## The walkthrough

| Time | Show | Say |
|---|---|---|
| 0:00 | Website | "Northstar is a fictional office supplier. Inquiries arrive as free text, and a big order can wait behind spam. RevFlow sorts them and does the copying. People keep the decisions." |
| 0:25 | Fill in the form and send | "The browser checks the fields for convenience. The server checks them again, because anyone can call it without the form. The customer sees this confirmation only after the request is saved." |
| 1:00 | Dashboard, Refresh, open the lead | "Three things are kept apart: what the customer wrote, what the AI estimated, and what fixed rules calculated." |
| 1:30 | The score and its reasons | "The AI gave the category and the intent. It did not give the score. This is a table of points, so the same lead always gets the same score, and I can explain every number." |
| 2:00 | "Open in HubSpot": contact, deal, note | "The CRM holds the record. The reply draft is a note. Nothing in this system can send an email to a customer." |
| 2:25 | Slack | "Sales gets one message, without personal details." |
| 2:40 | Send the same request again, then show that HubSpot and Slack did not change | "The same request twice makes nothing new. That matters because networks retry and people double-click." |
| 3:10 | A lead that needs review. Without one of your own, use the sample data | "Here the AI was not sure, so a person is asked. The lead is still saved." |
| 3:30 | The diagram in the README | "Each step can fail and be tried again without losing or repeating a lead." |
| 3:45 | The results in the README | "30 test leads, 23 classified, all correct. I wrote the set for this project, so it shows that it works as designed, not that it is perfect. The limits are written down in the repository." |

## If something goes wrong

- **The lead shows "Processing":** wait a moment and press Refresh. A step that failed is tried again after about 5 minutes. Say so: it is a feature.
- **A service is down:** open **Automation activity** and show the recorded reason.
- **Nothing works:** remove the addresses from `frontend\.env.local`, restart `npm run dev`, and show the sample data. Say that it is sample data.

## Afterwards

Watch the recording once only for names, email addresses, keys and tabs that should not be there. Then publish it and put the link near the top of the README.
