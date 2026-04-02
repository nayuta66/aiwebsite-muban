get
https://api.payssion.com/v2/refunds
Query Params
payment_id
string
reference
string
See Unique Reference Mode

status
string
enum

Allowed:
pending
refunded
time_created[lt]
string
Also support time_created[lte]

time_created[gt]
string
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
array
