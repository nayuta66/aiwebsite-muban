get
https://api.payssion.com/v2/payments
Query Params
id
string
Payment ID

reference
string
See Unique Reference Mode

status
string
enum

Allowed:
created
pending
paid
canceled
failed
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
