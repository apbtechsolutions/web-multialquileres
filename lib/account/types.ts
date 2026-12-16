export type AccountProfile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  mobile: string;
  birth_date: string;
  origin_channel: string;
};

export type ReservationUpdate = {
  at: string;
  message: string;
};

export type AccountReservation = {
  id: string;
  reservation_number: string;
  status: string;
  status_label: string;
  active: boolean;
  vehicle_name: string;
  vehicle_plate: string;
  start_datetime: string;
  end_datetime: string;
  pickup_branch: string;
  return_branch: string;
  estimated_total: string;
  currency: string;
  updates: ReservationUpdate[];
};
