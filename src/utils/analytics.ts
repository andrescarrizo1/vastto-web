/**
 * Módulo liviano de eventos de conversión VASTTO 3.0.
 * Emite hacia window.dataLayer (GTM/GA4) y window.fbq (Meta Pixel) solo si existen,
 * sin almacenar cookies ni datos personales del visitante.
 */
export type VasttoConversionEvent =
  | 'vastto_whatsapp_click'
  | 'vastto_form_submit'
  | 'vastto_diagnostic_request'
  | 'vastto_email_click'
  | 'vastto_demo_interaction';

export function trackVasttoEvent(
  eventName: VasttoConversionEvent,
  params: Record<string, string | number | boolean> = {}
): void {
  if (typeof window === 'undefined') return;
  const payload = {
    event: eventName,
    page_path: window.location.pathname,
    ...params,
  };
  const w = window as unknown as {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  };
  if (Array.isArray(w.dataLayer)) {
    w.dataLayer.push(payload);
  }
  if (typeof w.gtag === 'function') {
    w.gtag('event', eventName, params);
  }
  if (typeof w.fbq === 'function') {
    const fbMap: Record<VasttoConversionEvent, string> = {
      vastto_whatsapp_click: 'Contact',
      vastto_form_submit: 'Lead',
      vastto_diagnostic_request: 'Lead',
      vastto_email_click: 'Contact',
      vastto_demo_interaction: 'ViewContent',
    };
    w.fbq('track', fbMap[eventName] || 'CustomEvent', { content_name: eventName, ...params });
  }
}
