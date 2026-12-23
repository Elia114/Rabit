export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: 'En revisión',
  approved: 'Aprobado',
  rejected: 'Rechazado',
  suspended: 'Suspendido',
};

export const ROLE_LABELS = {
  customer: 'Cliente',
  courier: 'Repartidor',
  merchant: 'Negocio',
  support: 'Soporte',
  finance: 'Finanzas',
  admin: 'Administrador',
} as const;

export const VEHICLES = [
  { value: 'motorcycle', label: 'Moto', motor: true },
  { value: 'car', label: 'Auto', motor: true },
  { value: 'bicycle', label: 'Bicicleta', motor: false },
  { value: 'walking', label: 'A pie', motor: false },
] as const;
export type Vehicle = (typeof VEHICLES)[number]['value'];
export const isMotorVehicle = (vehicle: Vehicle) =>
  VEHICLES.some((v) => v.value === vehicle && v.motor);

type DocumentKind = { kind: string; label: string; required: boolean };

/** Documentos que pide RABIT. La base de datos aplica la misma lista al aprobar. */
export function courierDocuments(vehicle: Vehicle): DocumentKind[] {
  const motor = isMotorVehicle(vehicle);
  return [
    { kind: 'identity_front', label: 'Documento de identidad (frente)', required: true },
    { kind: 'identity_back', label: 'Documento de identidad (reverso)', required: true },
    ...(motor
      ? [
          { kind: 'license', label: 'Licencia de conducir', required: true },
          { kind: 'soat', label: 'SOAT', required: true },
          { kind: 'vehicle_card', label: 'Tarjeta de propiedad', required: true },
        ]
      : []),
    { kind: 'background_check', label: 'Antecedentes', required: false },
  ];
}

export const MERCHANT_DOCUMENTS: DocumentKind[] = [
  { kind: 'ruc_record', label: 'Ficha RUC', required: true },
  { kind: 'owner_identity', label: 'Documento de identidad del titular', required: true },
  { kind: 'operating_license', label: 'Licencia de funcionamiento', required: false },
  { kind: 'health_certificate', label: 'Certificado sanitario', required: false },
];

/** 0 = domingo, igual que en la base de datos; se muestra desde el lunes. */
export const WEEKDAYS = [
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 0, label: 'Domingo' },
] as const;
