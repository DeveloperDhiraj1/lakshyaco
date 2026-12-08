import React from 'react';

const WHATSAPP_NUMBER = String(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');
const HAS_VALID_WHATSAPP_NUMBER = /^91\d{10}$/.test(WHATSAPP_NUMBER);
const ENQUIRY_MESSAGE = 'Hello LakshyaCo EduTech, I would like to know more about your courses and services.';
const WHATSAPP_URL = HAS_VALID_WHATSAPP_NUMBER
  ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(ENQUIRY_MESSAGE)}`
  : undefined;

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 fill-current">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.064 2.875 1.213 3.074c.149.198 2.095 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.002-5.45 4.436-9.883 9.888-9.883 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.883-9.885 9.883m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.89c0 2.096.547 4.142 1.595 5.946L0 24l6.335-1.662a11.9 11.9 0 0 0 5.71 1.454h.005c6.554 0 11.89-5.335 11.893-11.89a11.821 11.821 0 0 0-3.48-8.414Z" />
    </svg>
  );
}

export default function WhatsAppContactButton() {
  const sharedClassName = 'flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition duration-200 hover:scale-105 hover:bg-[#20BD5A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40 active:scale-95';

  return (
    <div
      className="group fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] right-4 z-40 md:bottom-6 md:right-6"
      title="Chat with us on WhatsApp"
    >
      {WHATSAPP_URL ? (
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          className={sharedClassName}
        >
          <WhatsAppIcon />
        </a>
      ) : (
        <button
          type="button"
          disabled
          aria-label="Chat with us on WhatsApp"
          className={`${sharedClassName} cursor-not-allowed opacity-75`}
        >
          <WhatsAppIcon />
        </button>
      )}
      <span className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        Chat with us on WhatsApp
      </span>
    </div>
  );
}
