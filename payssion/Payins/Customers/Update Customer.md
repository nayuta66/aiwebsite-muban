put
https://api.payssion.com/v2/customers/{customer_id}
Body Params
reference
string
Not allowed in unique reference mode, See Unique Reference Mode

first_name
string
last_name
string
company
string
country
string
birth_date
date
phone
string
email
string
description
string
Responses

200
200

Response body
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
address
string
deleted
boolean
Defaults to true

400
400

Response body
object
error
object
type
string
message
string
code
string
