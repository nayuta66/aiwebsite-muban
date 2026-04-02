post
https://api.payssion.com/v2/payouts
Body Params
reference
string
Refer to merchant side's ID for this payout

payer_id
string
required
Payer ID

payout_method_id
string
required
Payout Method ID

amount
string
required
e.g. "1.00" in CNY

currency
string
required
ISO 4217, see currency

purpose
string
required
See payout purpose

description
string
Description

metadata
json
Responses

200
200

Response body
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
custom_field
string
time_created
string
time_succeeded
string
