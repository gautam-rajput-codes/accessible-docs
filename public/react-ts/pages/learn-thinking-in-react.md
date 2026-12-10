# Thinking in React

> **In this page:**
> - Learn how to break a design into a component hierarchy.
> - Build a static version of a React application using props.
> - Add minimal state and inverse data flow to make your app interactive.

React can change how you look at designs and build apps. When you build a user interface (UI) with React, you break it apart into pieces called *components*. Then, you describe the different visual states for each component. Finally, you connect your components so that data flows through them. 

This tutorial guides you through the thought process of building a searchable product data table with React and TypeScript.

## Start with the mockup

Imagine you already have a JSON API and a designer's mockup.

The JSON API returns data that looks like this:

```json
[
  { category: "Fruits", price: "$1", stocked: true, name: "Apple" },
  { category: "Fruits", price: "$1", stocked: true, name: "Dragonfruit" },
  { category: "Fruits", price: "$2", stocked: false, name: "Passionfruit" },
  { category: "Vegetables", price: "$2", stocked: true, name: "Spinach" },
  { category: "Vegetables", price: "$4", stocked: false, name: "Pumpkin" },
  { category: "Vegetables", price: "$1", stocked: true, name: "Peas" }
]
```

To implement a UI in React, you usually follow five steps.

## Step 1: Break the UI into a component hierarchy

Start by drawing boxes around every component and subcomponent in the mockup. Give each component a clear name. 

When deciding how to split a design into components, you can use these techniques:
* **Programming:** Use the same rules you use for creating a new function or object (such as separation of concerns). Each component should ideally do only one thing.
* **CSS:** Consider what you would make class selectors for.
* **Design:** Consider how the design layers are organized.

If your data is well-structured, it often maps naturally to your UI components. There are five main components in this app:

1. `FilterableProductTable` contains the entire app.
2. `SearchBar` receives user input.
3. `ProductTable` displays and filters the list based on user input.
4. `ProductCategoryRow` displays a heading for each category.
5. `ProductRow` displays a row for each product.

Arrange these components into a parent-child hierarchy:

* `FilterableProductTable`
    * `SearchBar`
    * `ProductTable`
        * `ProductCategoryRow`
        * `ProductRow`

## Step 2: Build a static version in React

Now, implement a version that renders your UI from the data model without any interactivity yet. Building a static version is straightforward and requires typing, while adding interactivity requires more planning.

To build a static version, pass data down using **props**. Props let a parent component send data to a child component. Do not use state yet. State is reserved only for data that changes over time.

Here is the static version written in TypeScript (`tsx`):

```tsx
interface Product {
  category: string;
  price: string;
  stocked: boolean;
  name: string;
}

interface ProductCategoryRowProps {
  category: string;
}

function ProductCategoryRow({ category }: ProductCategoryRowProps) {
  return (
    <tr>
      <th colSpan={2}>
        {category}
      </th>
    </tr>
  );
}

interface ProductRowProps {
  product: Product;
}

function ProductRow({ product }: ProductRowProps) {
  const name = product.stocked ? (
    product.name
  ) : (
    <span style={{ color: 'red' }}>
      {product.name}
    </span>
  );

  return (
    <tr>
      <td>{name}</td>
      <td>{product.price}</td>
    </tr>
  );
}

interface ProductTableProps {
  products: Product[];
}

function ProductTable({ products }: ProductTableProps) {
  const rows: React.ReactNode[] = [];
  let lastCategory: string | null = null;

  products.forEach((product) => {
    if (product.category !== lastCategory) {
      rows.push(
        <ProductCategoryRow
          category={product.category}
          key={product.category}
        />
      );
    }
    rows.push(
      <ProductRow
        product={product}
        key={product.name}
      />
    );
    lastCategory = product.category;
  });

  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Price</th>
        </tr>
      </thead>
      <tbody>{rows}</tbody>
    </table>
  );
}

function SearchBar() {
  return (
    <form>
      <input type="text" placeholder="Search..." />
      <label>
        <input type="checkbox" />{' '}
        Only show products in stock
      </label>
    </form>
  );
}

interface FilterableProductTableProps {
  products: Product[];
}

function FilterableProductTable({ products }: FilterableProductTableProps) {
  return (
    <div>
      <SearchBar />
      <ProductTable products={products} />
    </div>
  );
}

const PRODUCTS: Product[] = [
  { category: "Fruits", price: "$1", stocked: true, name: "Apple" },
  { category: "Fruits", price: "$1", stocked: true, name: "Dragonfruit" },
  { category: "Fruits", price: "$2", stocked: false, name: "Passionfruit" },
  { category: "Vegetables", price: "$2", stocked: true, name: "Spinach" },
  { category: "Vegetables", price: "$4", stocked: false, name: "Pumpkin" },
  { category: "Vegetables", price: "$1", stocked: true, name: "Peas" }
];

export default function App() {
  return <FilterableProductTable products={PRODUCTS} />;
}
```

> **Common Pitfall:** At this point, do not use any state values. Save state for the next step!

## Step 3: Find the minimal but complete representation of UI state

To make the UI interactive, you must let users change the underlying data model. You use **state** for this.

Keep your state minimal and follow the DRY (Don't Repeat Yourself) principle. Store only the absolute minimum changing data needed, and compute everything else on-demand.

Consider all the data in this app:
1. The original list of products
2. The search text entered by the user
3. The value of the checkbox
4. The filtered list of products

Which of these are state? Ask yourself:
* Does it remain unchanged over time? If so, it is not state.
* Is it passed in from a parent via props? If so, it is not state.
* Can you compute it based on existing state or props? If so, it is definitely not state.

What is left is state:
1. The original list of products is passed in as props, so it is **not state**.
2. The search text changes over time and cannot be computed, so it **is state**.
3. The checkbox value changes over time and cannot be computed, so it **is state**.
4. The filtered list of products can be computed from the original list, search text, and checkbox value, so it is **not state**.

> **Deep Dive:** **Props vs State**
> 
> * **Props** are like function arguments passed from parent to child to customize appearance.
> * **State** is a component's memory that lets it track information and change in response to interactions.

## Step 4: Identify where your state should live

Next, you need to find which component owns the state. For each piece of state:
1. Identify every component that renders something based on that state.
2. Find their closest common parent component.
3. Put the state in that common parent (or a component above it).

In this app, both `ProductTable` and `SearchBar` need the search text and checkbox value. Their closest common parent is `FilterableProductTable`. Therefore, the state values will live inside `FilterableProductTable`.

Add state using the `useState` Hook in TypeScript:

```tsx
interface FilterableProductTableProps {
  products: Product[];
}

function FilterableProductTable({ products }: FilterableProductTableProps) {
  const [filterText, setFilterText] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
```

Pass `filterText` and `inStockOnly` down to `ProductTable` and `SearchBar` as props.

## Step 5: Add inverse data flow

Currently, data flows down from parent to child. To let user inputs update the state, you must support **inverse data flow**. 

Because `FilterableProductTable` owns the state, only it can call `setFilterText` and `setInStockOnly`. To let `SearchBar` update that state, pass these setter functions down as props:

```tsx
function FilterableProductTable({ products }: FilterableProductTableProps) {
  const [filterText, setFilterText] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);

  return (
    <div>
      <SearchBar
        filterText={filterText}
        inStockOnly={inStockOnly}
        onFilterTextChange={setFilterText}
        onInStockOnlyChange={setInStockOnly}
      />
      <ProductTable
        products={products}
        filterText={filterText}
        inStockOnly={inStockOnly}
      />
    </div>
  );
}
```

Inside `SearchBar`, attach `onChange` event handlers to update the parent state:

```tsx
interface SearchBarProps {
  filterText: string;
  inStockOnly: boolean;
  onFilterTextChange: (text: string) => void;
  onInStockOnlyChange: (inStock: boolean) => void;
}

function SearchBar({
  filterText,
  inStockOnly,
  onFilterTextChange,
  onInStockOnlyChange
}: SearchBarProps) {
  return (
    <form>
      <input
        type="text"
        value={filterText}
        placeholder="Search..."
        onChange={(e) => onFilterTextChange(e.target.value)}
      />
      <label>
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => onInStockOnlyChange(e.target.checked)}
        />{' '}
        Only show products in stock
      </label>
    </form>
  );
}
```

Here is the complete, interactive TypeScript code for the application:

```tsx
import { useState } from 'react';

interface Product {
  category: string;
  price: string;
  stocked: boolean;
  name: string;
}

interface FilterableProductTableProps {
  products: Product[];
}

function FilterableProductTable({ products }: FilterableProductTableProps) {
  const [filterText, setFilterText] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);

  return (
    <div>
      <SearchBar
        filterText={filterText}
        inStockOnly={inStockOnly}
        onFilterTextChange={setFilterText}
        onInStockOnlyChange={setInStockOnly}
      />
      <ProductTable
        products={products}
        filterText={filterText}
        inStockOnly={inStockOnly}
      />
    </div>
  );
}

interface ProductCategoryRowProps {
  category: string;
}

function ProductCategoryRow({ category }: ProductCategoryRowProps) {
  return (
    <tr>
      <th colSpan={2}>
        {category}
      </th>
    </tr>
  );
}

interface ProductRowProps {
  product: Product;
}

function ProductRow({ product }: ProductRowProps) {
  const name = product.stocked ? (
    product.name
  ) : (
    <span style={{ color: 'red' }}>
      {product.name}
    </span>
  );

  return (
    <tr>
      <td>{name}</td>
      <td>{product.price}</td>
    </tr>
  );
}

interface ProductTableProps {
  products: Product[];
  filterText: string;
  inStockOnly: boolean;
}

function ProductTable({ products, filterText, inStockOnly }: ProductTableProps) {
  const rows: React.ReactNode[] = [];
  let lastCategory: string | null = null;

  products.forEach((product) => {
    if (
      product.name.toLowerCase().indexOf(
        filterText.toLowerCase()
      ) === -1
    ) {
      return;
    }
    if (inStockOnly && !product.stocked) {
      return;
    }
    if (product.category !== lastCategory) {
      rows.push(
        <ProductCategoryRow
          category={product.category}
          key={product.category}
        />
      );
    }
    rows.push(
      <ProductRow
        product={product}
        key={product.name}
      />
    );
    lastCategory = product.category;
  });

  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Price</th>
        </tr>
      </thead>
      <tbody>{rows}</tbody>
 +    </table>
  );
}

interface SearchBarProps {
  filterText: string;
  inStockOnly: boolean;
  onFilterTextChange: (text: string) => void;
  onInStockOnlyChange: (inStock: boolean) => void;
}

function SearchBar({
  filterText,
  inStockOnly,
  onFilterTextChange,
  onInStockOnlyChange
}: SearchBarProps) {
  return (
    <form>
      <input
        type="text"
        value={filterText}
        placeholder="Search..."
        onChange={(e) => onFilterTextChange(e.target.value)}
      />
      <label>
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => onInStockOnlyChange(e.target.checked)}
        />{' '}
        Only show products in stock
      </label>
    </form>
  );
}

const PRODUCTS: Product[] = [
  { category: "Fruits", price: "$1", stocked: true, name: "Apple" },
  { category: "Fruits", price: "$1", stocked: true, name: "Dragonfruit" },
  { category: "Fruits", price: "$2", stocked: false, name: "Passionfruit" },
  { category: "Vegetables", price: "$2", stocked: true, name: "Spinach" },
  { category: "Vegetables", price: "$4", stocked: false, name: "Pumpkin" },
  { category: "Vegetables", price: "$1", stocked: true, name: "Peas" }
];

export default function App() {
  return <FilterableProductTable products={PRODUCTS} />;
}
```

## Key Takeaways

- Break UIs into components that match your data model hierarchy.
- Build static versions first using props before adding state or interactivity.
- Keep state minimal and DRY, computing derived values on-the-fly.
- Place state in the closest common parent of all components that need it.
- Use inverse data flow (passing callback functions via props) to let child components update parent state.
