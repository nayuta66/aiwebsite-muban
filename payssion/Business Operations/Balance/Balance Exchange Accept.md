post
https://api.payssion.com/v2/balance_exchange/accept
Use this interface to accept a balance exchange quote between different balance currencies, perform a balance exchange.

One balance exchange corresponds to two balance transaction records(adjustment type), one of which is a deduction and one of which is an increase, synchronizing the update of the balance.

Body Params
quote_id
string
required
Quote ID, returned from /balance_exchange/quote API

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
currency_buy
string
amount_buy
string
currency_sell
string
amount_sell
string
fx_converted
number
Defaults to 0
status
string
description
string
type
string
time_created
string
time_expired
string
