post
https://api.payssion.com/v2/balance_exchange/quote
Use this interface for initiating exchange requests between account balances

Typical scenarios:
For payin business, the merchant needs to switch the settlement currency.
For payout business, the merchant needs to convert to the originating currency as the available balance for remittance when the local currency balance is insufficient.
Typical applications:
Converting 10.00 CNY to the corresponding USD
Parameters: currency_buy: USD, currency_sell: CNY, amount_sell: 10.00

Convert CNY balance to 10.00 USD
Parameters: currency_buy: USD, currency_sell: CNY, amount_buy: 10.00

Description of returned parameters
status: pending (when requested), succeeded (when accepted)
fx_converted: currency_sell / currency_buy
For accounts of type payin: apply currency conversion fee rate for payout.
For accounts of type payout: apply currency conversion fee rate for payout.
time_expired: defaults to 23:59:59 on the day of expiration.
Body Params
currency_buy
string
required
Currency to buy, ISO 4217

currency_sell
string
required
Currency to sell, ISO 4217

amount_buy
string
Amount to buy, pass one of amount_buy or amount_sell

amount_sell
string
Amount to sell, pass one of amount_buy or amount_sell

description
string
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
