# C - Derivable Traits

> **In this page:**
> - Learn how the `derive` attribute automatically implements standard library traits for structs and enums.
> - Explore common derivable traits like `Debug`, `PartialEq`, `Eq`, `PartialOrd`, `Ord`, `Clone`, `Copy`, `Hash`, and `Default`.
> - Understand when each trait is needed, what rules apply, and how they behave.

## Introduction to Derivable Traits

Throughout this book, we have used the `derive` attribute on structs and enums. 
The `derive` attribute tells Rust to generate code. This code implements a trait with default behavior on your custom type.

In this appendix, we list all standard library traits that support `derive`. Each section explains:
- What operators and methods the derived trait enables.
- What the default implementation does.
- What implementing the trait means for your type.
- When you are allowed (or not allowed) to use it.
- Examples of operations that need the trait.

If you want custom behavior instead of the default `derive` behavior, check the standard library documentation for that trait to implement it manually.

### Traits That Cannot Be Derived

Only specific standard library traits can be used with `derive`. Other traits lack sensible default behavior, so you must implement them yourself.

For example, `Display` handles formatting text for end users. The Rust compiler does not know what your users should see, which parts are relevant, or how the data should look. Because of this, `Display` cannot be derived.

Libraries can also define their own `derive` macros for custom traits. Using `derive` involves procedural macros, which are covered in Chapter 20.

---

## `Debug` for Programmer Output

The `Debug` trait enables debug formatting inside format strings. You indicate this by writing `:?` inside `{}` placeholders.

`Debug` lets you print an instance of your type for debugging. It helps you and other programmers inspect data while the program runs.

For example, the `assert_eq!` macro requires the `Debug` trait. If an equality test fails, `assert_eq!` prints the values so you can see why they did not match.

---

## `PartialEq` and `Eq` for Equality Comparisons

### `PartialEq`

The `PartialEq` trait lets you compare two instances of a type to check if they are equal. It enables the `==` and `!=` operators.

When you derive `PartialEq` for a struct, two instances are equal only if **all** of their fields are equal. If any field differs, they are not equal. 
When you derive `PartialEq` for an enum, each variant equals itself, but different variants are not equal.

The `assert_eq!` macro requires `PartialEq` so it can compare instances.

### `Eq`

The `Eq` trait has no methods. It signals that every value of your type is always equal to itself.

You can only apply `Eq` to types that already implement `PartialEq`. However, not all types with `PartialEq` can implement `Eq`. 
For example, floating-point numbers (`f32` and `f64`) use `NaN` (Not a Number). `NaN` is not equal to itself, so floating-point numbers do not implement `Eq`.

An example where `Eq` is required is as keys in a `HashMap<K, V>`. The map needs `Eq` to verify whether two keys are identical.

---

## `PartialOrd` and `Ord` for Ordering Comparisons

### `PartialOrd`

The `PartialOrd` trait lets you compare instances for sorting. It enables `<`, `>`, `<=`, and `>=` operators. You can only apply `PartialOrd` to types that also implement `PartialEq`.

Deriving `PartialOrd` implements the `partial_cmp` method. This method returns an `Option<Ordering>`. It returns `None` if the values cannot be ordered. 
For example, floating-point `NaN` values cannot be ordered. Comparing any float with `NaN` using `partial_cmp` returns `None`.

When derived on a struct, `PartialOrd` compares fields one by one in the order they appear in the definition. When derived on an enum, variants declared earlier are considered smaller than variants declared later.

The `rand` crate's `gen_range` method requires `PartialOrd` to generate random values within a specified range.

### `Ord`

The `Ord` trait guarantees that any two values of your type can be ordered. It implements the `cmp` method, which returns an `Ordering` instead of an `Option<Ordering>` because a valid order always exists.

You can only apply `Ord` to types that implement both `PartialOrd` and `Eq`. 
When derived on structs and enums, `cmp` behaves the same way as `partial_cmp`.

An example where `Ord` is required is storing values in a `BTreeSet<T>`, which keeps data sorted.

---

## `Clone` and `Copy` for Duplicating Values

### `Clone`

The `Clone` trait lets you explicitly create a deep copy of a value. This duplication process can run custom code and copy heap data. 

Deriving `Clone` implements the `clone` method. It calls `clone` on every part of your type. Therefore, every field inside your type must also implement `Clone`.

An example where `Clone` is required is calling the `to_vec` method on a slice. A slice does not own its items, but the new vector returned by `to_vec` must own its items. Thus, `to_vec` calls `clone` on each item, requiring the item type to implement `Clone`.

### `Copy`

The `Copy` trait lets you duplicate a value by simply copying the bits stored on the stack. No custom code runs, making it very fast.

`Copy` defines no methods. This prevents programmers from overriding methods and accidentally running slow code. Everyone can assume a `Copy` operation is extremely fast.

You can derive `Copy` on any type whose fields all implement `Copy`. 
Any type that implements `Copy` must also implement `Clone`. Its `Clone` implementation performs the exact same task as `Copy`.

`Copy` is rarely required explicitly. Types marked as `Copy` have optimizations that eliminate the need to call `clone`, making code cleaner. Anything you can do with `Copy`, you can also do with `Clone` (though `Clone` might occasionally require explicit calls).

---

## `Hash` for Mapping a Value to a Value of Fixed Size

The `Hash` trait lets you take a value of any size and map it to a fixed-size value using a hash function.

Deriving `Hash` implements the `hash` method. It combines the result of calling `hash` on every part of your type. Therefore, all fields in your type must also implement `Hash`.

An example where `Hash` is required is storing keys in a `HashMap<K, V>` for efficient data lookup.

---

## `Default` for Default Values

The `Default` trait lets you create a default value for a type. 

Deriving `Default` implements the `default` function. It calls `default` on every part of your type. Therefore, all fields in your type must also implement `Default`.

The `Default::default` function is commonly used with struct update syntax (like `..Default::default()`). It lets you customize a few fields of a struct while setting all remaining fields to their default values.

Another example where `Default` is required is calling `unwrap_or_default` on an `Option<T>`. If the `Option<T>` is `None`, this method returns the default value for `T`.
