# Known limitations

What RevFlow does not do, does poorly, or has not proven. Test details are in [TEST_PLAN.md](TEST_PLAN.md).

## The AI

- **23 of 23 is a small, friendly test.** The leads, the expected answers and the prompt come from the same project. With no wrong answer, the test did not find where the AI fails.
- **The confidence limit is not proven.** Below 70% goes to a person. That number separated the clear and unclear test messages, but the value is the model's own estimate, and no wrong answer was seen to compare it with.
- **A message can still mislead the AI.** Two attempts to give it orders failed. Others may succeed. The damage is limited to a wrong label: the AI cannot add a field, set a score or reach another service.
- **A wrong label changes the score.** Category and intent together are worth up to 40 of 100 points. A wrong but confident answer is not caught.
- **`quantity` is of little use:** it adds unlike things together.

## Privacy

- The customer's message goes to DeepSeek, an outside company. Name, email, phone and company are left out, but a customer can type them into the message.
- n8n keeps finished leads for 90 days. Failed ones stay until a person deals with them. Backups keep older data until they are replaced.
- It has not been reviewed for any privacy law. Use invented people only.

## Security

- **For one computer only.** There is no HTTPS, the dashboard has one shared login, and password attempts are not limited. All three would have to change before anyone else could use it.
- The quote form has no protection against spam or floods.

## Operation

- **Nothing works while the computer or n8n is off,** and nothing sends an alert about that. A wrong Slack token also silences the alerts.
- Backups are started by hand and stay on the same disk unless you copy them.
- The dashboard loads the whole list each time. That is fine up to about 500 leads.
- When a person clears a review in HubSpot, no reply draft is written afterwards, and the score does not change.
- If Slack does not confirm a message, it is not sent again. The lead is marked as failed, and a person checks the channel.
- HubSpot's free plan allows 10 custom properties, and RevFlow uses all of them. HubSpot test accounts expire after 90 days unless renewed.
- The logic lives in n8n's workflow files, which are harder to review than ordinary code. The important rules are in Code nodes with automated tests.

## Not tested

- The redesigned website form sending to the live workflow. The form's code and fields did not change, and the earlier design was tested live.
- A screen reader, real phones, Firefox and Safari.
- Real outages of HubSpot, DeepSeek and Slack. Only stand-ins can fail on demand.
- Heavy load. No test measured how many leads it can take at once.
- Restoring a real backup on another computer. Backup and restore were tested with throwaway data, on Windows only.
- Two test runs failed once each during development, and the cause was not found. Neither failure came back.

## What a real company would need first

HTTPS and separate users, a server that is always on, automatic off-site backups, spam protection, a privacy review with an agreement with the AI provider, and a few hundred real inquiries labeled by the sales team to measure the AI properly.
