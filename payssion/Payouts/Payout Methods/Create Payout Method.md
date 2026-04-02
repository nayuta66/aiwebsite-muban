post
https://api.payssion.com/v2/payees/{payee_id}/payout_methods
Request Params
details
For method = alipay_cn

Param Remark Example
account Alipay Mainland China account(Email address or E.164 format phone) +8613817641687
tom.smith@163.com
Body Params
method
string
enum
required
Payout method

alipay_cn
Allowed:
alipay_cn
details
object
required
Details for the passed method

details object
account
string
required
Alipay Mainland China account

description
string
Description

Responses

200
200

Response body
object
id
string
livemode
boolean
Defaults to true
object
string
account
string
method
string
payee
string
details
object
account
string
time_created
string
