post
https://api.payssion.com/v2/subscriptions
Body Params
reference
string
mandate_id
string
required
Created from Create Mandate API

email
string
For receiving possible invoice emails

currency
string
required
ISO 4217

amount
string
required
e.g. "1.00" in USD

description
string
interval_unit
string
enum
required
Interval unit for this subscription

day
Allowed:
day
week
month
quarter
year
times
int32
required
Total invoice times for this subscription, must > 1

interval_count
int32
Defaults to 1
The number of intervals between invoices. For example, interval=month and interval_count=3 bills every 3 months.

1
time_trial_end
string
if the subscription has a trial, the end of that trial, format‘Y-m-d’. Example 2025-07-23

metadata
json
Custom fields

Responses

200
200

Response body
object
id
string
object
string
livemode
boolean
Defaults to true
reference
string
customer_id
string
email
string
mandate_id
string
amount
string
currency
string
description
string
time_created
string
time_start
string
time_current_period_start
string
time_current_period_end
string
interval_unit
string
times
integer
Defaults to 0
times_completed
integer
Defaults to 0
status
string
metadata
object
custom_field
string
interval_count
integer
Defaults to 0
time_trial_end
string
time_trial_start
string
