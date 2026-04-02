post
https://api.payssion.com/v2/mandates/{mandate_id}/verify
(conditional)

If you create an object with action.type = verify_otp, then you need to collect OTP from the customer and call this API in order to continue the process.

Payment methods that need OTP verification during mandate: qiwi

📘
Test mode

In test mode, you can use 999999 to simulate a wrong OTP code.

Body Params
otp_code
string
required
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
payment_method
string
terminal_type
string
customer_id
string
status
string
time_signed
string
time_created
string
failure_message
string
failure_code
string
return_url
string
metadata
object
extra
object
action
object
type
string
