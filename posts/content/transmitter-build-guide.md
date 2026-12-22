---
id: transmitter-build-guide
title: 'Centauri Transmitter Build Guide'
description: 'A step-by-step guide for building and using the Centauri Transmitter'
---

# Centauri Transmitter: Build Guide

## Acquire the Parts
Acquire the necessary Centauri Transmitter Kit from the shop, as this kit contains everything you will need to put together the *Transmitter Platform* that will be USB-attached to your computer, acting as the control interface that the pilot uses to communicate with your *Centauri Quadcopter*.

We'll start with the Transmitter Carrier Board, the "secret ingredient" in the Transmitter:

![PCB](https://i.imgur.com/qVmFbOf.jpeg)

This printed circuit board completes all necessary connections between the electrical components required in this transmitter platform.

Be sure to also print the custom-designed frame for the Transmitter Carrier Board as well, shown below. You can find the `.stl` files for this [on Thingiverse]().

![3d print](https://i.imgur.com/WMfH8Ed.jpeg)

## Solder the Pico on
Step by step, we'll solder each electrical component onto the carrier board, starting first with the Raspberry Pi Pico, the "brain" of this transmitter platform. We'll do so by first soldering **male header pins** into the carrier board.

Place your carrier board in a pair of helping hands, held like so:

![helping hands](https://i.imgur.com/jJtKxwx.jpeg)

Take a strip of 20 male header pins and place them on one side of the carrier board's pico footprint, shown below:

![header pins](https://i.imgur.com/6Yc3cPV.jpeg)

To solder these header pins in, we will have to access *the back side* of the carrier board. So, flip the carrier board over, securing it with one helping hand and holding the header pins with the other, shown here:

![flipped](https://i.imgur.com/clq3zch.jpeg)

![flipped2](https://i.imgur.com/dSw76yh.png)

As you can see in the photo above, the exposed bottoms of the pins are is where we will use our soldering iron to apply a bit of solder, completing each pins electrical connection with the board's pad it is inserted in. However, we do *not* want to do these all at once right now! *First*, we will do *only one*. The reason for this is because we want the ability to re-heat that solder on that one pin as we *readjust* the exact positioning of the first header pin strip.

![only one](https://i.imgur.com/jacIYvw.png)

Once you have soldered that one down with the header pins aligned how you want, now go ahead and solder the remainder of the pins on the underside!

![solder_remainder](https://i.imgur.com/lYkXup4.png)