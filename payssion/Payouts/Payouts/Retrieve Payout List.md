get
https://api.payssion.com/v2/payouts
Query Params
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
time_created[lt]
string
Also support time_created[lte]

time_created[gt]
string
Also support time_created[gte]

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
payer_id
string
payee_id
string
method
string
method_id
string
currency
string
currency_local
string
amount
string
amount_local
string
failure_message
string
failure_code
string
status
string
description
string
metadata
object

metadata object
custom_field
string
time_created
string
time_succeeded
string
