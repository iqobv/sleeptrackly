'use client';

import { FormContent, FormFields } from '@/components/UI';
import { Bundle, FullProduct, Item, ProductType } from '@shared/types';
import { Button } from '@shared/ui';
import { useEffect, useState } from 'react';
import { ProductCard } from '../../ProductCard/ProductCard';
import { BaseProductCard } from '../../ProductCard/ProductCard.types';
import { ProductItemModal } from './ProductItemsModal/ProductItemsModal';
import { PRODUCTS_FIELDS } from './productFields';

interface ProductFormProps {
	isEdit?: boolean;
	isLoading?: boolean;
	initData?: FullProduct;
}

interface SelectedProduct {
	id: string;
	type: ProductType;
	data: Item | Bundle;
}

export const ProductForm = ({
	isEdit,
	isLoading = false,
	initData,
}: ProductFormProps) => {
	const [selectedItem, setSelectedItem] = useState<BaseProductCard | null>(
		null,
	);

	useEffect(() => {
		if (initData) {
			const defaultFields: BaseProductCard = {
				id: initData.id,
				type: initData.type,
				bundle: initData.bundle || null,
				item: initData.item || null,
				itemType: initData.itemType || null,
			};

			setSelectedItem(defaultFields);
		}
	}, [initData]);

	const handleSelectItem = (item: BaseProductCard | null) => {
		setSelectedItem(item);
	};

	return (
		<FormContent
			buttonLabel={isEdit ? 'Update Product' : 'Create Product'}
			isEdit={isEdit}
			isLoading={isLoading}
		>
			<ProductItemModal handleSelectItem={handleSelectItem} />
			{selectedItem && (
				<ProductCard product={selectedItem} maxWidth={300}>
					{() => (
						<Button
							onClick={() => handleSelectItem(null)}
							color="secondary"
							fullWidth
						>
							Deselect
						</Button>
					)}
				</ProductCard>
			)}
			<FormFields fields={PRODUCTS_FIELDS} />
		</FormContent>
	);
};
