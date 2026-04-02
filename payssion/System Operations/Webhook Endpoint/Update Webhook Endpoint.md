put
https://api.payssion.com/v2/webhook_endpoints/{webhook_id}
Body Params
url
string
Webhook endpoint URL

event_types
array of strings
Events need to receive, see: webhooks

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
secret
string
description
string
time_created
string
