import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/require-admin';
import { StaffToolsClient } from '@/components/admin/tools/StaffToolsClient';

export const metadata: Metadata = {
  title: 'Công cụ Staff | BaSa3D Admin',
  description: 'Xóa nhãn AI / metadata, nén ảnh WebP hàng loạt và tạo mã QR tĩnh ngay trên trình duyệt.',
};

export default async function StaffToolsPage() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Công cụ Staff</h1>
        <p className="text-sm text-muted-foreground">
          Xử lý ảnh (gỡ C2PA/IPTC/EXIF, nén WebP) và tạo mã QR tĩnh ngay trên trình duyệt — không gửi file lên server.
        </p>
      </div>

      <StaffToolsClient />
    </div>
  );
}
