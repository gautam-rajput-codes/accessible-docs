# Storing Lists of Values with Vectors

> **In this page:**
> - What vectors (`Vec<T>`) are and how they store lists of values next to each other in memory.
> - How to create, update, read, and iterate over vectors safely using Rust's borrow checker.
> - How to use enums to store values of different types in a single vector.

The first collection type we will look at is `Vec<T>`, also known as a vector. 

Vectors let you store more than one value in a single data structure. All values are placed right next to each other in memory. 

Vectors can only store values of the exact same type. They are very useful when you have a list of items, such as lines of text in a file or prices in a shopping cart.

---

## Creating a New Vector

To create a new, empty vector, call the `Vec::new` function.

**Listing 8-1 (main.rs):** *Creating a new, empty vector to hold values of type `i32`*
```rust
let v: Vec<i32> = Vec::new();
```

Notice the type annotation here: `<i32>`. Because we are not inserting any values right away, Rust does not know what kind of elements we want to store. 

Vectors use generics. The standard library provides `Vec<T>` to hold any type. When we create an empty vector, we use angle brackets to tell Rust what specific type it will hold. Here, `v` holds integers of type `i32`.

### Creating a Vector with Initial Values

Most of the time, you create a `Vec<T>` with initial values. Rust can automatically figure out (infer) the type, so you rarely need type annotations.

Rust provides the `vec!` macro to create a new vector pre-filled with values.

**Listing 8-2 (main.rs):** *Creating a new vector containing values*
```rust
let v = vec![1, 2, 3];
```

Because we provided `i32` numbers, Rust infers that `v` has the type `Vec<i32>`. No type annotation is needed.

---

## Updating a Vector

To add elements to an existing vector after creation, use the `push` method.

**Listing 8-3 (main.rs):** *Using the `push` method to add values to a vector*
```rust
let mut v = Vec::new();

v.push(5);
v.push(6);
v.push(7);
v.push(8);
```

Just like any other variable in Rust, if you want to change its contents, you must make it mutable using the `mut` keyword. 

The numbers we add are all `i32`, so Rust infers the type automatically.

---

## Reading Elements of Vectors

There are two main ways to read a value stored in a vector:
1. Using indexing syntax (`&v[index]`)
2. Using the `get` method (`v.get(index)`)

**Listing 8-4 (main.rs):** *Using indexing syntax and the `get` method to access an item in a vector*
```rust
let v = vec![1, 2, 3, 4, 5];

let third: &i32 = &v[2];
println!("The third element is {third}");

let third: Option<&i32> = v.get(2);
match third {
    Some(third) => println!("The third element is {third}"),
    None => println!("There is no third element."),
}
```

### Important Details About Reading:
- Vectors are indexed starting at **zero**. To get the third element, we use index `2`.
- Using `&` and `[]` gives us a reference to the element.
- Using the `get` method returns an `Option<&T>`, which we can safely handle using a `match` expression.

### Handling Invalid Indexes (Panics vs. Options)

What happens if you try to access an index that does not exist? For example, asking for index `100` in a vector of only `5` items.

**Listing 8-5 (main.rs):** *Attempting to access the element at index 100 in a vector containing five elements*
```rust
let v = vec![1, 2, 3, 4, 5];

let does_not_exist = &v[100];
let does_not_exist = v.get(100);
```
*Note: This example does not compile yet / will panic if executed.*

- **The `[]` method** causes the program to **panic** (crash) when it encounters a bad index. Use this when you want your program to crash if someone tries to access past the end of the vector.
- **The `get` method** returns `None` safely without crashing. Use this when an out-of-bounds access might happen during normal program execution (such as user input), allowing your code to handle the missing value gracefully.

---

## Borrowing and Safety Rules

When you hold a reference to a vector's data, Rust's borrow checker enforces ownership rules. You cannot mutate a vector while an immutable reference to its contents is still active.

**Listing 8-6 (main.rs):** *Attempting to add an element to a vector while holding a reference to an item*
```rust
let mut v = vec![1, 2, 3, 4, 5];

let first = &v[0];

v.push(6);

println!("The first element is: {first}");
```
*Note: This example does not compile.*

### Why does this fail to compile?
At first glance, this might look safe. Why should a reference to the first element care if we add something to the end? 

Because vectors store items right next to each other in memory, adding a new element might require allocating a brand-new, larger block of memory and copying all old elements there if there is no room left. If that happens, the old reference (`first`) would point to deallocated memory. Rust's borrow checker prevents this memory bug entirely.

> *Note: For more on the internal implementation of `Vec<T>`, see the [Rustonomicon](../nomicon/vec/vec.html).*

---

## Iterating Over the Values in a Vector

To visit every element in a vector one by one, use a `for` loop.

### Iterating Immutably (Reading Only)

**Listing 8-7 (main.rs):** *Printing each element in a vector by iterating using a `for` loop*
```rust
let v = vec![100, 32, 57];
for i in &v {
    println!("{i}");
}
```

### Iterating Mutably (Modifying Values)

To change the values inside a vector while looping, use mutable references (`&mut v`) and the dereference operator (`*`).

**Listing 8-8 (main.rs):** *Iterating over mutable references to elements in a vector*
```rust
let mut v = vec![100, 32, 57];
for i in &mut v {
    *i += 50;
}
```

The `*` dereference operator lets us access and modify the actual value stored inside `i`.

---

## Using an Enum to Store Multiple Types

Vectors can normally only store values of a single type. However, if you need a list containing different types, you can define an **enum** whose variants hold different data types. Because all enum variants share the same enum type, you can store them in a single vector!

**Listing 8-9 (main.rs):** *Defining an enum to store values of different types in one vector*
```rust
enum SpreadsheetCell {
    Int(i32),
    Float(f64),
    Text(String),
}

let row = vec![
    SpreadsheetCell::Int(3),
    SpreadsheetCell::Text(String::from("blue")),
    SpreadsheetCell::Float(10.12),
];
```

Rust needs to know vector types at compile time so it knows exactly how much memory to allocate. Combining an enum with a `match` expression ensures that your code handles every possible data type safely.

---

## Dropping a Vector Drops Its Elements

Like any struct in Rust, a vector is cleaned up (dropped) when it goes out of scope.

**Listing 8-10 (main.rs):** *Showing where the vector and its elements are dropped*
```rust
{
    let v = vec![1, 2, 3, 4];

    // do stuff with v
} // <- v goes out of scope and is freed here
```

When a vector is dropped, all of its contents are cleaned up as well.

---

Now that we have covered vectors, let's move on to the next collection type: `String`!
