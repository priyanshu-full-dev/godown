'use client';

import React, { useState, useEffect, useCallback } from 'react';
import ProductsView from '@/components/products/ProductsView';
import { Product, CategoryItem } from '@/lib/data';
import { ChallanRecord } from '../billing/BillingView';

interface ProductsPageContainerProps {
  categoryName?: string;
  productId?: string;
}

export default function ProductsPageContainer({ categoryName, productId }: ProductsPageContainerProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [challans, setChallans] = useState<ChallanRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load products, categories & challans from MongoDB Atlas API on mount
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [prodRes, catRes, challanRes] = await Promise.allSettled([
          fetch('/api/products'),
          fetch('/api/categories'),
          fetch('/api/challans')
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

        if (challanRes.status === 'fulfilled') {
          const chData = await challanRes.value.json();
          if (!isCancelled && chData.success && Array.isArray(chData.data)) {
            setChallans(chData.data);
          }
        }
      } catch (err) {
        console.error('Failed to load products/categories/challans from MongoDB:', err);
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

  const handleUpdateCategory = useCallback(async (updatedCategory: CategoryItem & { oldName?: string }) => {
    setCategories(prev => prev.map(c => (c.name.toLowerCase() === (updatedCategory.oldName || updatedCategory.name).toLowerCase()) ? updatedCategory : c));
    if (updatedCategory.oldName && updatedCategory.oldName !== updatedCategory.name) {
      setProducts(prev => prev.map(p => p.category === updatedCategory.oldName ? { ...p, category: updatedCategory.name } : p));
    }
    try {
      const res = await fetch('/api/categories', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedCategory)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to update category' };
      }
      return { success: true };
    } catch (err) {
      console.error('Failed to update category:', err);
      return { success: false, error: 'Network error while updating category' };
    }
  }, []);

  const handleDeleteCategory = useCallback(async (catName: string, id?: string) => {
    setCategories(prev => prev.filter(c => c.name.toLowerCase() !== catName.toLowerCase()));
    try {
      const param = id ? `id=${id}` : `name=${encodeURIComponent(catName)}`;
      const res = await fetch(`/api/categories?${param}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to delete category' };
      }
      return { success: true };
    } catch (err) {
      console.error('Failed to delete category:', err);
      return { success: false, error: 'Network error while deleting category' };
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
      if (!res.ok || !data.success || !data.data?.id) {
        setProducts(prev => prev.filter(p => p.id !== tempId));
        throw new Error(data.error || 'Failed to create product');
      }
      setProducts(prev =>
        prev.map(p => p.id === tempId ? data.data : p)
      );
    } catch (err) {
      setProducts(prev => prev.filter(p => p.id !== tempId));
      console.error('Failed to create product in MongoDB:', err);
      throw err;
    }
  }, []);

  const handleUpdateProduct = useCallback(async (updatedProduct: Product) => {
    let previousProduct: Product | undefined;
    setProducts(prev => {
      previousProduct = prev.find(p => p.id === updatedProduct.id || (p.code && p.code === updatedProduct.code));
      return prev.map(p => (p.id === updatedProduct.id || (p.code && p.code === updatedProduct.code)) ? updatedProduct : p);
    });

    try {
      const res = await fetch('/api/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProduct)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (previousProduct) {
          setProducts(prev =>
            prev.map(p => (p.id === updatedProduct.id || (p.code && p.code === updatedProduct.code)) ? previousProduct! : p)
          );
        }
        throw new Error(data.error || 'Failed to update product');
      }
      if (data.data) {
        setProducts(prev => 
          prev.map(p => (p.id === updatedProduct.id || (p.code && p.code === updatedProduct.code)) ? data.data : p)
        );
      }
    } catch (err) {
      if (previousProduct) {
        setProducts(prev =>
          prev.map(p => (p.id === updatedProduct.id || (p.code && p.code === updatedProduct.code)) ? previousProduct! : p)
        );
      }
      console.error('Failed to update product in MongoDB:', err);
      throw err;
    }
  }, []);

  const handleDeleteProduct = useCallback(async (id: string) => {
    let deletedSnapshot: Product | undefined;
    setProducts(prev => {
      deletedSnapshot = prev.find(p => p.id === id);
      return prev.filter(p => p.id !== id);
    });

    try {
      const res = await fetch(`/api/products?id=${id}`, {
        method: 'DELETE'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        if (deletedSnapshot) {
          setProducts(prev => [deletedSnapshot!, ...prev]);
        }
        throw new Error(data.error || 'Failed to delete product');
      }
    } catch (err) {
      if (deletedSnapshot) {
        setProducts(prev => prev.some(p => p.id === id) ? prev : [deletedSnapshot!, ...prev]);
      }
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
      challans={challans}
      initialCategory={categoryName}
      initialProductId={productId}
      onAddCategory={handleAddCategory}
      onUpdateCategory={handleUpdateCategory}
      onDeleteCategory={handleDeleteCategory}
      onAddProduct={handleAddProduct}
      onUpdateProduct={handleUpdateProduct}
      onDeleteProduct={handleDeleteProduct}
    />
  );
}

