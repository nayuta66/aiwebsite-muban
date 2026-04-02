get
https://api.payssion.com/v2/mandates
Query Params
reference
string
See Unique Reference Mode

page
string
per_page
string
Defaults to 10
10
time_created[lt]
string
Also support time_created[lte]

time_created[gt]
string
Also support time_created[gte]

customer_id
string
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
