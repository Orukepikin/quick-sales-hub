import Link from "next/link";

type PolicySection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  closing?: string;
};

const sections: PolicySection[] = [
  {
    title: "1. Who we are and how to contact us",
    paragraphs: [
      "Quick Sales Hub is an online marketplace that enables users to buy and sell products and communicate with other users. The Services are operated by Quick Sales Tech Hub.",
      "Website: https://www.quicksalehub.com/",
      "Privacy and customer support email: quicksaleshub@gmail.com",
      "If you have questions about this Privacy Policy, your personal information, or a request to delete your account, contact us using the email address above."
    ]
  },
  {
    title: "2. Information we collect",
    paragraphs: ["Depending on how you use the Services, we may collect the following categories of information:"],
    bullets: [
      "Account and contact information: such as your name, email address, telephone number, login credentials and information you provide when registering or managing your account.",
      "Profile, product and listing information: such as profile details, product descriptions, photographs, prices, availability and other content you upload or publish.",
      "Communications: such as messages exchanged between buyers and sellers through the marketplace and communications sent to customer support.",
      "Payment and transaction information: such as transaction references, payment status, amounts, refunds and related order details. Payments may be processed by Paystack. We do not intend to collect or store full payment card details where those details are handled directly by the payment provider.",
      "Orders and delivery information: such as items purchased, seller and buyer details needed to fulfil an order, delivery address, shipping details and order history.",
      "Device and technical information: such as device type, operating system, app version, IP address, log information, diagnostic data and identifiers used for analytics or service operation.",
      "Approximate location information: if you grant the relevant permission or otherwise provide location information, we may collect approximate location data to support relevant marketplace features.",
      "Usage and analytics information: such as how users interact with pages and features, app performance and general usage patterns, through tools including Google Analytics and Firebase Analytics."
    ]
  },
  {
    title: "3. How we use information",
    bullets: [
      "to create and manage user accounts and authenticate users;",
      "to display product listings and enable buying, selling and searching;",
      "to facilitate communication between buyers and sellers;",
      "to process, confirm and manage payments, orders, refunds and deliveries;",
      "to provide customer support and respond to questions, complaints and account requests;",
      "to operate, maintain, secure and improve the Services, including troubleshooting and analytics;",
      "to detect, investigate and help prevent fraud, abuse, security incidents and violations of our terms;",
      "to comply with applicable laws and enforce our agreements; and",
      "to send service-related notices and, where permitted, information about features or updates."
    ]
  },
  {
    title: "4. Payments and third-party services",
    paragraphs: [
      "We use third-party service providers to support parts of the Services. These may include Paystack for payment processing, Google Analytics and Firebase Analytics for analytics and app measurement, and hosting, communications, security or delivery providers needed to operate the marketplace.",
      "When you make a payment, the payment provider may collect and process payment information under its own privacy terms. We may receive transaction-related information, such as payment confirmation, reference number and status, so that we can manage your order.",
      "Third-party providers process information in accordance with their own terms and privacy policies. We encourage you to review the privacy information provided by those services."
    ]
  },
  {
    title: "5. When we share information",
    paragraphs: ["We may share information in the following circumstances:"],
    bullets: [
      "with buyers, sellers and other users when necessary to provide marketplace functions, communicate about a listing or fulfil an order;",
      "with payment providers, delivery partners, hosting providers, analytics providers and other service providers that help us operate the Services;",
      "when required by law, regulation, court order or a lawful request from a public authority;",
      "to protect the rights, safety and security of Quick Sales Hub, our users or others, including investigating suspected fraud or misuse; or",
      "in connection with a business transfer, merger, restructuring or sale of assets, subject to appropriate safeguards."
    ],
    closing: "We do not sell users' personal information for money. We share information only as described in this Policy or as otherwise explained to you when the information is collected."
  },
  {
    title: "6. Cookies and similar technologies",
    paragraphs: ["The website may use cookies and similar technologies to support essential website functions, remember preferences, understand website usage and improve performance. You can manage cookies through your browser settings. Disabling certain cookies may affect how parts of the website work."]
  },
  {
    title: "7. Data retention",
    paragraphs: ["We keep personal information for as long as reasonably necessary for the purposes described in this Policy, including providing the Services, maintaining transaction records, resolving disputes, enforcing agreements and meeting legal or accounting obligations. Retention periods may differ depending on the type of information and the reason it is held. When information is no longer required, we will take reasonable steps to delete it or otherwise remove identifying details, subject to applicable law."]
  },
  {
    title: "8. Account deletion requests",
    paragraphs: [
      "You can request deletion of your Quick Sales Hub account by emailing our customer support team at quicksaleshub@gmail.com. Please use the subject line “Account Deletion Request” and include the email address or phone number associated with your account so that we can identify and verify your request.",
      "We may contact you to verify that you own the account before processing the request. After verification, we will take steps to delete or de-identify personal information associated with the account, subject to information that we are legally required or permitted to retain, such as certain transaction, fraud prevention, security or accounting records. If some information must be retained, we will restrict its use to the applicable purpose and retain it only for as long as required.",
      "Deleting the app from your device does not itself delete your account or the information associated with it. To request account deletion, contact us by email as described above."
    ]
  },
  {
    title: "9. Data security",
    paragraphs: ["We use reasonable technical and organisational measures intended to protect personal information against unauthorised access, loss, misuse, alteration or disclosure. However, no website, application or method of electronic storage or transmission is completely secure, and we cannot guarantee absolute security."]
  },
  {
    title: "10. International data transfers",
    paragraphs: ["Your information may be processed or stored in countries other than the country where you live, including countries where our service providers operate. Where required by applicable law, we will use appropriate safeguards for international transfers of personal information."]
  },
  {
    title: "11. Your privacy rights",
    paragraphs: ["Depending on your location and applicable law, you may have rights to request access to, correction of, deletion of or restriction of the processing of your personal information, and to object to certain processing or request a copy of your information. To exercise a right, contact quicksaleshub@gmail.com. We may need to verify your identity and may be unable to fulfil a request where an exception under applicable law applies."]
  },
  {
    title: "12. Children’s privacy",
    paragraphs: ["The Services are not intended for children who are below the minimum age required to use the Services under applicable law. We do not knowingly collect personal information from children in violation of applicable law. If you believe a child has provided us with personal information, contact us so that we can review the matter and take appropriate action."]
  },
  {
    title: "13. Changes to this Privacy Policy",
    paragraphs: ["We may update this Privacy Policy from time to time to reflect changes to the Services, our practices or legal requirements. When we make changes, we will update the effective date at the top of this page. Where required by law, we will provide additional notice or seek consent."]
  },
  {
    title: "14. Contact us",
    paragraphs: ["For questions, privacy concerns or account deletion requests, contact:", "Quick Sales Tech Hub", "Email: quicksaleshub@gmail.com", "Website: https://www.quicksalehub.com/"]
  }
];

export const metadata = {
  title: "Privacy Policy | Quick Sales Hub",
  description: "How Quick Sales Hub collects, uses, stores and shares information across its website and Android application."
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-gray-50 text-gray-800">
      <header className="bg-[#101827] text-white">
        <div className="mx-auto max-w-4xl px-5 py-6">
          <Link href="/" className="font-bold text-lg hover:text-yellow-400">Quick Sales Hub</Link>
        </div>
      </header>
      <article className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
        <div className="mb-10 border-b border-gray-200 pb-8">
          <p className="mb-3 text-sm font-bold uppercase text-blue-700">Quick Sales Hub</p>
          <h1 className="text-3xl font-extrabold text-gray-950 sm:text-4xl">Privacy Policy</h1>
          <p className="mt-3 text-sm text-gray-500">Effective date: 3 December 2026</p>
          <p className="mt-6 leading-7">
            This Privacy Policy explains how Quick Sales Tech Hub (“Quick Sales Hub”, “we”, “us” or “our”) collects, uses, stores and shares information when you use the Quick Sales Hub website, Android application and related marketplace services (together, the “Services”).
          </p>
        </div>
        <div className="space-y-9">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="mb-3 text-xl font-bold text-gray-950">{section.title}</h2>
              {section.paragraphs?.map((paragraph) => <p key={paragraph} className="mb-3 leading-7">{paragraph}</p>)}
              {section.bullets && <ul className="mb-3 list-disc space-y-2 pl-6">{section.bullets.map((item) => <li key={item} className="leading-7">{item}</li>)}</ul>}
              {section.closing && <p className="leading-7">{section.closing}</p>}
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
