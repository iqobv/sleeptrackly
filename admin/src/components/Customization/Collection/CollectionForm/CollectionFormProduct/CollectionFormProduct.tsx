'use client';

import { BaseCollectionDto } from '@/dto/customization/collection.dto';
import { CollectionProduct } from '@/types/customization/collection/collection.types';
import { FullProduct } from '@shared/types';
import {
	Button,
	Modal,
	ModalContent,
	ModalHeader,
	ModalTrigger,
	SectionHeader,
} from '@shared/ui';
import { useEffect, useState } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import styles from './CollectionFormProduct.module.scss';
import { CollectionFormProductBody } from './CollectionFormProductBody';
import { CollectionFormProductGrid } from './CollectionFormProductGrid';

interface CollectionFormProductProps {
	initialData?: CollectionProduct[];
}

export const CollectionFormProduct = ({
	initialData,
}: CollectionFormProductProps) => {
	const { setValue, control } = useFormContext<BaseCollectionDto>();

	const [selectedProducts, setSelectedProducts] = useState<FullProduct[]>([]);

	useEffect(() => {
		if (initialData)
			setSelectedProducts(initialData.map(({ product }) => product));
	}, [initialData]);

	const selectedProductIds =
		useWatch({
			control,
			name: 'productIds',
		}) || [];

	const handleSelect = (product: FullProduct) => {
		const isSelected = selectedProductIds.includes(product.id);

		if (isSelected) {
			const newSelected = selectedProductIds.filter((id) => id !== product.id);
			setSelectedProducts((prev) => prev.filter((p) => p.id !== product.id));
			setValue('productIds', newSelected, { shouldDirty: true });
		} else {
			setSelectedProducts((prev) => [...prev, product]);
			setValue('productIds', [...selectedProductIds, product.id], {
				shouldDirty: true,
			});
		}
	};

	return (
		<div className={styles.collectionFormProduct}>
			<SectionHeader
				title="Products"
				titleProps={{ variant: 'body1' }}
				padding={5}
			/>
			<Modal>
				<ModalTrigger asChild>
					<Button>Select Products</Button>
				</ModalTrigger>
				<ModalContent className={styles.modalContent}>
					<ModalHeader>Select Products</ModalHeader>
					<CollectionFormProductBody
						onToggleProduct={handleSelect}
						selectedProducts={selectedProducts}
					/>
				</ModalContent>
			</Modal>
			{selectedProducts.length > 0 && (
				<CollectionFormProductGrid
					products={selectedProducts}
					onToggleProduct={handleSelect}
					selectedProducts={selectedProducts}
				/>
			)}
		</div>
	);
};
