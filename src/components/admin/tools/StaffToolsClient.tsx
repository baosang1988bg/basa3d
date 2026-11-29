'use client';

import { useState } from 'react';
import { QrCode, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ImageProcessorPanel } from './ImageProcessorPanel';
import { QrGeneratorPanel } from './QrGeneratorPanel';

type ToolTab = 'image' | 'qr';

export function StaffToolsClient() {
  const [activeTab, setActiveTab] = useState<ToolTab>('image');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <Button
          type="button"
          variant={activeTab === 'image' ? 'default' : 'outline'}
          onClick={() => setActiveTab('image')}
        >
          <ShieldCheck className="mr-2 h-4 w-4" />
          Xóa nhãn AI & Nén ảnh
        </Button>
        <Button
          type="button"
          variant={activeTab === 'qr' ? 'default' : 'outline'}
          onClick={() => setActiveTab('qr')}
        >
          <QrCode className="mr-2 h-4 w-4" />
          Tạo mã QR tĩnh
        </Button>
      </div>

      {activeTab === 'image' ? <ImageProcessorPanel /> : <QrGeneratorPanel />}
    </div>
  );
}
