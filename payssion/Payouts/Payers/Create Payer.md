post
https://api.payssion.com/v2/payers
Body Params
reference
string
Refer to merchant side's payer id

entity_type
string
enum
required
Entity type

individual
Allowed:
individual
entity_details
object
required
Entity details

entity_details object
first_name
string
required
First name(and middle name if exists)

last_name
string
required
Last name

birth_date
string
Birth date, in yyyy-mm-dd format, required when create Payer

nationality
string
required
Nationality, in ISO 3166 alpha-2 format

email
string
Email address

phone
string
Phone, in E.164 format

document_type
string
enum
Document type, required when create Payer

national_id
Allowed:
national_id
passport
driving_license
business_license
document_number
string
Document number, required when create Payer

residential_address
object
Required when entity_type = individual

residential_address object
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
registered_address
object
Required when entity_type = company

registered_address object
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
business_address
object
Required when entity_type = company

business_address object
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
account
string
time_created
string
livemode
boolean
Defaults to true
reference
string
entity_type
string
entity_details
object
nationality
string
document_type
string
document_number
string
first_name
string
last_name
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
description
string
