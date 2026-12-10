# Methods

> **In this page:**
> - Learn how to define methods on structs using `impl` blocks and the `self` parameter.
> - Explore how Rust uses automatic referencing and dereferencing when calling methods.
> - Understand associated functions (like constructors) and multiple `impl` blocks.

Methods are similar to functions. We declare them with the `fn` keyword and a name. They can have parameters and return values, and they contain code that runs when called. 

Unlike regular functions, methods belong to a struct (or an enum or a trait object). Their first parameter is always `self`, which represents the specific instance of the struct that is calling the method.

## Defining Methods

Let's change the `area` function from earlier. Instead of taking a `Rectangle` instance as a parameter, we will define an `area` method directly on the `Rectangle` struct. 

**Listing 5-13 (src/main.rs):** *Defining an `area` method on the `Rectangle` struct*
```rust
#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }
}

fn main() {
    let rect1 = Rectangle {
        width: 30,
        height: 50,
    };

    println!(
        "The area of the rectangle is {} square pixels.",
        rect1.area()
    );
}
```

### The `impl` Block

To define a function inside the context of `Rectangle`, we start an `impl` (implementation) block. Everything inside this `impl` block is associated with the `Rectangle` type. 

Next, we move the `area` function inside the `impl` curly brackets. We change its first parameter to `self`. 

In `main`, we use **method syntax** to call `area` on our `Rectangle` instance. Method syntax places a dot after the instance, followed by the method name, parentheses, and any arguments (`rect1.area()`).

### The `&self` Parameter

In the signature for `area`, we use `&self` instead of `rectangle: &Rectangle`. 

The `&self` is short for `self: &Self`. Inside an `impl` block, `Self` is an alias for the type of the struct (`Rectangle`). 

We must include `&` in front of `self` to show that the method borrows the instance immutably. 
- Methods can take ownership of `self` (using just `self`).
- Methods can borrow `self` immutably (using `&self`).
- Methods can borrow `self` mutably (using `&mut self`).

We use `&self` here because we only want to read the data in the struct, not modify it. Taking ownership with `self` is rare and is usually only used when transforming `self` into something else.

### Why Use Methods?

Methods provide better organization. Instead of making users search around our library for functions, we group everything you can do with a type inside its `impl` block.

### Methods with the Same Name as Fields

You can give a method the same name as one of the struct's fields. For example:

**Listing (src/main.rs):** *Defining a method with the same name as a field*
```rust
impl Rectangle {
    fn width(&self) -> bool {
        self.width > 0
    }
}

fn main() {
    let rect1 = Rectangle {
        width: 30,
        height: 50,
    };

    if rect1.width() {
        println!("The rectangle has a nonzero width; it is {}", rect1.width);
    }
}
```

Here, the `width` method returns `true` if the width is greater than `0`. 
- When we write `rect1.width()`, Rust knows we mean the method because of the parentheses.
- When we write `rect1.width`, Rust knows we mean the field because there are no parentheses.

Methods that only return the value of a field are called **getters**. Getters let you keep fields private while allowing read-only access through your public API.

---

## Where’s the `->` Operator?

In C and C++, you use `.` to call a method on an object directly, and `->` if you are calling it on a pointer. 

Rust does not have a `->` operator. Instead, Rust uses **automatic referencing and dereferencing**. 

When you call a method with `object.something()`, Rust automatically inserts `&`, `&mut`, or `*` to match the method's signature. For example, these two calls are identical:

```rust
# #[derive(Debug,Copy,Clone)]
# struct Point {
#     x: f64,
#     y: f64,
# }
#
# impl Point {
#    fn distance(&self, other: &Point) -> f64 {
#        let x_squared = f64::powi(other.x - self.x, 2);
#        let y_squared = f64::powi(other.y - self.y, 2);
#
#        f64::sqrt(x_squared + y_squared)
#    }
# }
# let p1 = Point { x: 0.0, y: 0.0 };
# let p2 = Point { x: 5.0, y: 6.5 };
p1.distance(&p2);
(&p1).distance(&p2);
```

The first one is much cleaner. Because methods have a clear receiver (`self`), Rust automatically figures out whether the method needs to read, mutate, or consume the data.

---

## Methods with More Parameters

Methods can take multiple parameters. Let's add a second method named `can_hold` to `Rectangle`. 

This method checks if a second `Rectangle` can fit completely inside the first one (`self`). 

**Listing 5-14 (src/main.rs):** *Using the as-yet-unwritten `can_hold` method*
```rust
fn main() {
    let rect1 = Rectangle {
        width: 30,
        height: 50,
    };
    let rect2 = Rectangle {
        width: 10,
        height: 40,
    };
    let rect3 = Rectangle {
        width: 60,
        height: 45,
    };

    println!("Can rect1 hold rect2? {}", rect1.can_hold(&rect2));
    println!("Can rect1 hold rect3? {}", rect1.can_hold(&rect3));
}
```
*Note: This example does not compile yet until we define `can_hold`.*

The expected output is:
```text
Can rect1 hold rect2? true
Can rect1 hold rect3? false
```

Here is the implementation of `can_hold`:

**Listing 5-15 (src/main.rs):** *Implementing the `can_hold` method on `Rectangle`*
```rust
impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn can_hold(&self, other: &Rectangle) -> bool {
        self.width > other.width && self.height > other.height
    }
}
```

Additional parameters go after `self` in the method signature, just like in regular functions.

---

## Associated Functions

All functions defined inside an `impl` block are called **associated functions** because they are associated with the struct type. 

You can define associated functions that do **not** have `self` as their first parameter. Because they don't take an instance, they are not methods. We have already used one of these: `String::from`.

Associated functions that are not methods are often used as **constructors** to return a new instance of the struct. They are commonly named `new`, though `new` is not a special keyword in Rust.

For example, we can create an associated function named `square` that creates a square `Rectangle`:

**Filename: src/main.rs**
```rust
impl Rectangle {
    fn square(size: u32) -> Self {
        Self {
            width: size,
            height: size,
        }
    }
}
```

The `Self` keyword in the return type and function body is an alias for `Rectangle`. 

To call an associated function, use the `::` syntax with the struct name, like this: `let sq = Rectangle::square(3);`.

---

## Multiple `impl` Blocks

Each struct is allowed to have multiple `impl` blocks. For example, Listing 5-15 is completely equivalent to splitting the methods into two separate `impl` blocks:

**Listing 5-16:** *Rewriting using multiple `impl` blocks*
```rust
impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }
}

impl Rectangle {
    fn can_hold(&self, other: &Rectangle) -> bool {
        self.width > other.width && self.height > other.height
    }
}
```

There is no functional need to separate methods into multiple `impl` blocks here, but it is valid syntax. Multiple `impl` blocks become very useful later when working with generic types and traits.

---

## Summary

Structs let you create custom types tailored to your domain. They keep related pieces of data together and clearly named. 

Inside `impl` blocks, you can define associated functions. Methods are a specific kind of associated function that define the behaviors and operations that instances of your structs can perform.
