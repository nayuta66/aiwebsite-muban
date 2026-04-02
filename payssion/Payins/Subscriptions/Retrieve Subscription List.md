get
https://api.payssion.com/v2/subscriptions
Query Params
id
string
Subscription ID

time_created[lt]
string
required
Also support time_created[lte]

time_created[gt]
string
required
Also support time_created[gte]

page
int32
required
Defaults to 1
1
per_page
int32
required
Defaults to 10
10
mandate_id
string
reference
string
status
string
enum

Allowed:
created
active
canceled
completed
incomplete
Responses

200
200

Response body
object
object
string
url
string
has_more
boolean
Defaults to true
data
array of objects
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
currency_local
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

metadata object
custom_field
string
interval_count
integer
Defaults to 0
time_trial_end
string
time_trial_start
string
