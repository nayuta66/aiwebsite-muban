post
https://api.payssion.com/v2/webhook_endpoints
Body Params
url
string
required
Webhook endpoint URL, use it to receive Payssion callback notification

event_types
array of strings
required
Events need to receive, see: webhooks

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
livemode
boolean
Defaults to true
url
string
event_types
array of strings
account
string
description
string
time_created
string
