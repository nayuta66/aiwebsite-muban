post
https://api.payssion.com/v2/payees
Body Params
reference
string
entity_type
string
enum
required
Defaults to individual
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

passport
Allowed:
national_id
passport
driving_license
business_license
document_number
string
Document number, required when create Payer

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
description
string
