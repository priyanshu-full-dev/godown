'use client';

import React, { useState, useEffect, useCallback } from 'react';
import ProductsView from '@/components/products/ProductsView';
import { Product, CategoryItem } from '@/lib/data';

interface ProductsPageContainerProps {
  categoryName?: string;
}

export default function ProductsPageContainer({ categoryName }: ProductsPageContainerProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load products & categories from MongoDB Atlas API on mount
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [prodRes, catRes] = await Promise.allSettled([
          fetch('/api/products'),
          fetch('/api/categories')
        ]);

        if (prodRes.status === 'fulfilled') {
          const prodData = await prodRes.value.json();
          if (!isCancelled && Array.isArray(prodData.data)) {
            setProducts(prodData.data);
          }
        }

        if (catRes.status === 'fulfilled') {
          const catData = await catRes.value.json();
          if (!isCancelled && Array.isArray(catData.data)) {
            setCategories(catData.data);
          }
        }
      } catch (err) {
        console.error('Failed to load products/categories from MongoDB:', err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleAddCategory = useCallback(async (newCategory: CategoryItem) => {
    const tempId = `cat-${Date.now()}`;
    const optimisticCategory: CategoryItem = {
      ...newCategory,
      id: tempId
    };

    setCategories(prev => {
      const exists = prev.some(c => c.name.toLowerCase() === newCategory.name.toLowerCase());
      if (exists) return prev;
      return [...prev, optimisticCategory];
    });

    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCategory)
      });
      const data = await res.json();
      if (data.success && data.data) {
        setCategories(prev => prev.map(c => c.id === tempId ? data.data : c));
        return { success: true };
      } else {
        // Rollback
        setCategories(prev => prev.filter(c => c.id !== tempId));
        return { success: false, error: data.error || 'Failed to add category' };
      }
    } catch (err) {
      console.error('Failed to save category to MongoDB:', err);
      return { success: false, error: 'Network error while saving category' };
    }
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
      categories={categories}
      initialCategory={categoryName}
      onAddCategory={handleAddCategory}
      onAddProduct={handleAddProduct}
      onUpdateProduct={handleUpdateProduct}
      onDeleteProduct={handleDeleteProduct}
    />
  );
}

