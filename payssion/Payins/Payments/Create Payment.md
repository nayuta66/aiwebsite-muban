post
https://api.payssion.com/v2/payments
Request Params
flow
The default value depends on payment method

Value Remark
indirect including redirect to link, web URL, app, etc.
direct including QR code, scan, ticket
direct payment flow is always be direct(including subscription payment)
terminal_type
Only pass this param when flow = indirect

Value Remark
web default
app
customer_id
If the customer_id parameter is passed, it becomes possible to query the transaction history of this customer.

Only one of the customer_id and mandate_id params can be passed.

mandate_id
If the mandate_id parameter is passed, as long as the mandate is valid, the payment becomes a direct payment, this means the debit can be initiated directly without the consumer's action to pay. It also identifies which customer paid for it. For more detail about the mandate, visit: Create Customer Mandate

Only one of the customer_id and mandate_id params can be passed.

Response Params
payment.action
type = redirect_to_url
Example:

JSON

{
"type": "redirect_to_url",
"redirect_to_url": {
"url": "https://some-gateway.com/api/open/v1/ac/cashier/self/codevalue/checkout.htm?codeValue=281666040095AYuV1kHYR6Ixph30nX449BfS"
}
Instruction:

Redirect customer to APP URL to continue

type = redirect_to_app
Example:

JSON

{
"type": "redirect_to_app",
"redirect_to_app": {
"url": "alipays://platformapi/startApp?appId=10000007&actionType=route&qrcode=281666040091kpWB2tD6k9hJyn1kG1Vv3kSL&externalThrough=%7B%22acTerminalType%22%3A%22WAP%22%7D"
}
}
Instruction:

Redirect customer to URL to continue

type = verify_otp
Example:

JSON

{
"type": "verify_otp"
}
Instruction:

Wait for the customer to receive OTP, gather OTP and call POST mandates/:mandate_id/verify API to continue

type = display_qr_code
Example:

JSON

{
"type": "display_qr_code",
"display_qr_code": {
"data": "00020101021226730014B...sHOarh630455D4",
"image_url_svg": "",
"image_url_png": ""
}
}
Instruction:

Display the QR code to the customer to continue

type = display_details
Example:

JSON

{
"type": "display_details",
"display_details": {
// fields here vary in different payment methods
}
}
Example for boleto_br:

JSON

{
"type": "display_details",
"display_details": {
"code": "33299958000000100000001119018473501600286435",
"number": "33290001151901847350416002864359995800000010000"
}
}
Example for banktransfer_mx:

JSON

{
"type": "display_details",
"display_details": {
"country": "",
"currency": "",
"bank_name": "",
"bank_code": "",
"bank_branch_name": "",
"bank_branch_code": "",
"account_holder_name": "",
"account_number": "",
"reference": ""
}
}
Example for paycash_mx:

JSON

{
"type": "display_details",
"display_details": {
"reference": ""
}
}
Instruction:

Display the details to the customer to continue

Body Params
reference
string
Refer to merchant side's payment id, see Unique Reference Mode

payment_method
string
required
flow
string
enum
Defaults to indirect

indirect
Allowed:
indirect
direct
terminal_type
string
enum
Defaults to web

web
Allowed:
web
app
currency
string
required
ISO 4217, see more on currency

amount
string
required
e.g. "1.00" in USD

customer_id
string
mandate_id
string
return_url
string
Synchronized redirect address after payment success, e.g. https://merchant.com/payment-success.html

metadata
json
Custom fields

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
payment_method
string
terminal_type
string
time_created
string
time_paid
string
time_expired
string
reference
string
source
string
source_id
string
customer_id
string
currency
string
currency_local
string
amount
string
amount_paid
string
amount_refunded
string
amount_local_paid
string
amount_local_refunded
string
failure_message
string
failure_code
string
status
string
paid
boolean
Defaults to true
description
string
action
object
type
string
redirect_to_url
object

redirect_to_url object
url
string
metadata
object
custom_field
string
extra
object
