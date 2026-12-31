export interface Profile {
  id: string;
  display_name: string;
  contact_note: string | null;
}

export interface TradeEvent {
  id: string;
  slug: string;
  name: string;
  status: 'upcoming' | 'active' | 'archived';
  event_date: string | null;
}

export interface CardItem {
  id: string;
  event_id: string;
  owner_id: string;
  image_url: string;
  thumb_url: string;
  title: string | null;
  tags: string[];
  is_available: boolean;
  created_at: string;
  profiles?: Pick<Profile, 'display_name' | 'contact_note'>;
}
