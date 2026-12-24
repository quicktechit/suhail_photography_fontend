export type AccessMode = 'public' | 'pin_protected' | 'face_only';
export type PhotoStatus = 'awaiting_upload' | 'pending' | 'processing' | 'indexed' | 'failed';
export type BookingStatus = 'new' | 'contacted' | 'confirmed' | 'archived';

export interface StudioEvent {
  id: string;
  slug: string;
  code: string;
  name_en: string;
  name_ar: string;
  event_date: string | null;
  venue_en: string;
  venue_ar: string;
  tag_en?: string;
  tag_ar?: string;
  description_en?: string;
  description_ar?: string;
  access_mode: AccessMode;
  watermark_enabled: boolean;
  is_published: boolean;
  photo_count: number;
  indexed_count: number;
}

export interface StudioPackage {
  id: number;
  slug: string;
  name_en: string;
  name_ar: string;
  tag_en: string;
  tag_ar: string;
  price_qar: number;
  is_featured: boolean;
  is_active: boolean;
  items_en: string[];
  items_ar: string[];
  sort_order?: number;
}

export interface UploadBatch {
  id: string;
  event: string;
  source_device: string;
  total_files: number;
  total_bytes: number;
  confirmed_files: number;
  failed_files: number;
  status: string;
  created_at: string;
}

export interface BookingInquiry {
  id: string;
  customer_name: string;
  phone_whatsapp: string;
  event_date: string;
  package_name_snapshot: string;
  notes: string;
  preferred_language: 'en' | 'ar';
  status: BookingStatus;
  created_at: string;
}

export interface PresignInstruction {
  client_id: string;
  photo_id?: string;
  object_key?: string;
  skipped: boolean;
  reason?: string;
  mode?: 'single_put' | 'multipart';
  upload_url?: string;
  headers?: Record<string, string>;
  multipart_upload_id?: string;
  part_size_bytes?: number;
  part_count?: number;
  parts?: Array<{ part_number: number; url: string }>;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface AdminEventPhoto {
  id: string;
  original_filename: string;
  content_type: string;
  file_size_bytes: number;
  width: number | null;
  height: number | null;
  preview_url: string;
  thumbnail_url: string;
  original_url: string;
  sort_order: number;
  is_cover: boolean;
  face_index_status: PhotoStatus;
  faces_detected: number;
  batch: string | null;
  sha256_checksum: string;
  processing_error: string;
  processed_at: string | null;
  created_at: string;
}

export interface PresignResponse {
  batch_id: string;
  event_slug: string;
  duplicates_skipped: number;
  total_queued: number;
  instructions: PresignInstruction[];
}
