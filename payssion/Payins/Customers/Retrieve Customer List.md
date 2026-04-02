get
https://api.payssion.com/v2/customers
Query Params
reference
string
See Unique Reference Mode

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
required
Also support time_created[lte]

time_created[gt]
string
Also support time_created[gte]

email
string
phone
string
E.164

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
first_name
string
last_name
string
company
string
country
string
description
string
birth_date
string
email
string
phone
string
deleted
boolean
Defaults to true
