'use client';

import React, { useState, useEffect, useCallback } from 'react';
import ProductsView from '@/components/products/ProductsView';
import { Product, INITIAL_PRODUCTS } from '@/lib/data';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load products from MongoDB Atlas API on mount
  useEffect(() => {
    let isCancelled = false;

    async function loadProducts() {
      try {
        const prodRes = await fetch('/api/products');
        const prodData = await prodRes.json();
        if (!isCancelled && Array.isArray(prodData.data) && prodData.data.length > 0) {
          setProducts(prodData.data);
        }
      } catch (err) {
        console.error('Failed to load products from MongoDB:', err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleAddProduct = useCallback(async (newProduct: Omit<Product, 'id'>) => {
    const tempId = `prod-${Date.now()}`;
    const optimisticProduct: Product = {
      ...newProduct,
      id: tempId
    };

    setProducts(prev => [optimisticProduct, ...prev]);

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProduct)
      });
      const data = await res.json();
      if (data.success && data.data?.id) {
        setProducts(prev => 
          prev.map(p => p.id === tempId ? data.data : p)
        );
      }
    } catch (err) {
      console.error('Failed to create product in MongoDB:', err);
    }
  }, []);

  const handleUpdateProduct = useCallback(async (updatedProduct: Product) => {
    setProducts(prev => 
      prev.map(p => (p.id === updatedProduct.id || (p.code && p.code === updatedProduct.code)) ? updatedProduct : p)
    );

    try {
      const res = await fetch('/api/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProduct)
      });
      const data = await res.json();
      if (data.success && data.data) {
        setProducts(prev => 
          prev.map(p => (p.id === updatedProduct.id || (p.code && p.code === updatedProduct.code)) ? data.data : p)
        );
      }
    } catch (err) {
      console.error('Failed to update product in MongoDB:', err);
    }
  }, []);

  const handleDeleteProduct = useCallback(async (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));

    try {
      await fetch(`/api/products?id=${id}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.error('Failed to delete product in MongoDB:', err);
    }
  }, []);

  if (isLoading && products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] gap-3 text-text-muted">
        <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
        <span className="text-xs font-medium">Loading inventory products...</span>
      </div>
    );
  }

  return (
    <ProductsView 
      products={products}
      onAddProduct={handleAddProduct}
      onUpdateProduct={handleUpdateProduct}
      onDeleteProduct={handleDeleteProduct}
    />
  );
}
