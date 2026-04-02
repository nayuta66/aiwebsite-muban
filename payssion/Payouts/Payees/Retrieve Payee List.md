get
https://api.payssion.com/v2/payees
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
account
string
time_created
string
livemode
boolean
Defaults to true
reference
string
entity_type
string
entity_details
object

entity_details object
email
string
phone
string
last_name
string
birth_date
string
first_name
string
nationality
string
document_type
string
document_number
string
description
string
