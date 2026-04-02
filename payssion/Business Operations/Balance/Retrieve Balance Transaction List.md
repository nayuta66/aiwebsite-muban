get
https://api.payssion.com/v2/balance_transactions
Query Params
page
string
per_page
string
Defaults to 10
10
source_id
string
Can be payment id etc.

time_created[lt]
string
Also support time_created[lte]

time_created[gt]
string
Also support time_created[gte]

Response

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
source
string
source_id
string
source_currency
string
source_amount
string
currency
string
amount
string
fee
string
fee_detail
array of objects
object
amount
integer
Defaults to 0
currency
string
description
string
type
string
net
string
status
string
description
string
time_created
string
