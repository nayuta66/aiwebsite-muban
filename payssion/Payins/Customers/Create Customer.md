post
https://api.payssion.com/v2/customers
For some payment methods, specific fields are mandatory, if your customer's payment is possible to be initiated with these payment methods, be sure to pass these fields beforehand.

Payment Method Required Field
qiwi customer.phone
ovo_id customer.phone
boleto_br customer.document
customer.billing_address
Body Params
reference
string
Refer to merchant side's customer id, see Unique Reference Mode

first_name
string
First name(and middle name if exists) of customer

last_name
string
Last name of customer

company
string
Customer's company

description
string
Description

birth_date
string
Customer's birth date, in yyyy-mm-dd format

email
string
Email of customer

phone
string
Phone of customer, in E.164 format

country
string
Customer's country, in ISO 3166 alpha-2 format

address
object
Customer's residential address, see more on Address

address object
country
string
required
Defaults to US
Country for address, in ISO 3166 alpha-2 format

US
state
string
required
Also called as province in some country

city
string
required
city name

line1
string
required
Address line 1

line2
string
Address line 2

postal_code
string
Also called as zip code in some country

string
billing_address
object
Customer's billing address, see more on Address

billing_address object
country
string
required
Defaults to US
Country for address, in ISO 3166 alpha-2 format

US
state
string
required
Also called as province in some country

city
string
required
city name

line1
string
required
Address line 1

line2
string
Address line 2

postal_code
string
Also called as zip code in some country

string
document
object

document object
country
string
required
Country, in ISO 3166 alpha-2 format

type
string
enum
required
Document type

national_id
Allowed:
national_id
passport
driving_license
business_license
tax_id
number
string
required
Document number

Responses

200
200

Response body
object
id
string
object
string
account
string
time_created
string
livemode
boolean
Defaults to true
reference
string
first_name
string
last_name
string
company
string
country
string
description
string
birth_date
string
email
string
phone
string
address
object
country
string
state
string
city
string
line1
string
line2
string
postal_code
string
time_created
string
deleted
boolean
Defaults to true

400
400

Response body
object
error
object
type
string
message
string
code
string
