post
https://api.payssion.com/v2/refunds
If amount, currency is not passed, a full refund will be made, otherwise, a partial refund will be made according to the passed value.

Request Params
extra
For boleto_br:

Extra Field Remark
country required
currency required
bank_name required
bank_code required
bank_branch_name optional
bank_branch_code required
account_type required
account_holder_name required
account_number required
reference optional
For paycash_mx:

Extra Field Remark
country required
currency required
bank_name optional
bank_code required
bank_branch_name optional
bank_branch_code required
account_type required
account_holder_name required
account_number required
reference optional
Body Params
reference
string
Merchant side reference for refund, see Unique Reference Mode

payment_id
string
required
currency
string
ISO 4217, see more on currency

amount
string
e.g. "1.00" in USD

description
string
metadata
json
Custom fields

extra
json
Extra fields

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
payment_id
string
payment_method
string
time_created
string
time_refunded
string
reference
string
payment_reference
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
gateway_transaction_id
string
succeeded
boolean
Defaults to true
status
string
description
string
metadata
object
custom_field
string
extra
object
