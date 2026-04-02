get
https://api.payssion.com/v2/exchange_rates/latest
Exchange rates are constantly changing and you can use this interface to get the real-time exchange rates that Payssion uses to calculate so that your business involving amounts is predictable.

Query Params
base
string
Defaults to USD
ISO 4217

USD
quote
string
ISO 4217

Response

200
200

Response body
object
object
string
date
string
historical
boolean
Defaults to true
base
string
quotes
object
MYR
number
Defaults to 0
