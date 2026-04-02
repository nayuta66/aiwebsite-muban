Retrieve Payment Method List
get
https://api.payssion.com/v2/payment_methods
Query Params
country
string
required
ISO 3166 alpha-2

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
name
string
type
string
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
param
string
code
string
