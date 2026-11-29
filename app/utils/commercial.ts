export const commercialSections = [
  { id: 'my-day', label: 'Mi día comercial', icon: 'calendar', description: 'Organiza tus seguimientos, reuniones y próximos pasos comerciales.', detail: 'Un espacio para concentrar la actividad comercial del día y acceder a tus herramientas de trabajo.' },
  { id: 'sales', label: 'Consola de ventas', icon: 'list-ul', description: 'Una vista central del proceso comercial de la clínica.', detail: 'Consulta las áreas de trabajo que acompañan a tu equipo desde el primer contacto hasta el cierre.' },
  { id: 'clients', label: 'Clientes', icon: 'group', description: 'Personas y empresas con las que mantienes una relación comercial.', detail: 'La ficha comercial es independiente de la historia clínica y de los datos de atención del paciente.' },
  { id: 'leads', label: 'Leads', icon: 'user-plus', description: 'Contactos interesados en los servicios de tu clínica.', detail: 'El primer paso para organizar el contacto, conocer el interés y preparar el seguimiento.' },
  { id: 'opportunities', label: 'Oportunidades', icon: 'filter-alt', description: 'Posibles ventas y sus próximos pasos.', detail: 'Un espacio para dar seguimiento a las necesidades del cliente y al avance de cada oportunidad.' },
  { id: 'pipelines', label: 'Embudos y etapas', icon: 'slider-alt', description: 'Organiza las etapas de tu proceso de ventas.', detail: 'Define un recorrido comercial claro desde el contacto inicial hasta el cierre.' },
  { id: 'quotes', label: 'Cotizaciones', icon: 'file', description: 'Propuestas comerciales de servicios y tratamientos.', detail: 'Un espacio para organizar las propuestas que se presentan a cada cliente.' },
  { id: 'contracts', label: 'Contratos', icon: 'file-blank', description: 'Acuerdos y documentos de la relación comercial.', detail: 'Centraliza la consulta de los acuerdos vinculados con tus clientes.' },
  { id: 'marketing', label: 'Marketing', icon: 'line-chart', description: 'Organiza las acciones para atraer y contactar nuevos clientes.', detail: 'Un espacio para conectar las iniciativas de marketing con el seguimiento comercial.' },
] as const
export type CommercialSection = typeof commercialSections[number]
export const commercialPath = (id: string) => `/commercial/${id}`
