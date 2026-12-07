import React, { useState } from 'react';
import { ShoppingOutlined } from '@ant-design/icons';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export const ProductImage: React.FC<ProductImageProps> = ({ src, alt, className = '' }) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 dark:bg-zinc-800/80 text-slate-400 dark:text-zinc-500 ${className}`}
        aria-label={alt}
      >
        <ShoppingOutlined className="text-3xl mb-1 opacity-60" />
        <span className="text-xs font-medium tracking-wide uppercase opacity-70">No Image</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
      className={`object-cover ${className}`}
    />
  );
};
