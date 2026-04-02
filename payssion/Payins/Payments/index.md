Payment Mode
Regular Payment
Regular payments refer to payments initiated directly by the merchant calling the payment creation interface without passing the mandate_id parameter, which requires the consumer to complete the payment process by performing the action specified in the action returned.

Direct Payment
Direct payment refers to the type of payment where the consumer does not have to pay himself when the mandate_id parameter is passed, the payment is completed by direct debit.

Subscription Payment
Subscription payment is a special form of direct payment. It cannot be created directly. Whenever a subscription is created successfully, the debt is automatically created by Payssion each time the cycle is debited during the subscription lifecycle. Subscription payments support refunds just like regular payments.
