+++
title = "Simple Neural Network"
date = 2019-04-25
summary = "A minimal neural network that learns XOR."
repo = "https://github.com/jsusaki/snn"
+++

A simple neural network that solves the classic non-linear XOR (exclusive or) problem, using the smallest architecture that can.

## Problem

XOR is a classic non-linear classification problem: take two binary inputs and output 0 or 1 depending on their combination. No single straight line separates the classes, so a linear model can't learn it; a neural network, a universal non-linear function approximator, can.

| Input 1 | Input 2 | Output |
|:-:|:-:|:-:|
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

The network trains on the input matrix **X** (the first two columns) against the output vector **y** (the last column).

## Design

Three layers:

- Input layer: 2 neurons
- Hidden layer: 2 neurons
- Output layer: 1 neuron

### Feedforward

- Activation: sigmoid, `s(x) = 1 / (1 + e^-x)`
- Error: `E = truth − prediction`

### Backpropagation

- Optimization: gradient descent, `W += Δ`

## Next steps

- Write a tutorial explaining the underlying maths, algorithms and code.
- Redesign the network as object-oriented code.
- Build a network for image classification.

## Resources

- [Neural Networks and Deep Learning](http://neuralnetworksanddeeplearning.com/)
- [A Neural Network in 11 lines of Python](http://iamtrask.github.io/2015/07/12/basic-python-network/)
- [Hacker's guide to Neural Networks](http://karpathy.github.io/neuralnets/)
- [Deep Learning Book](https://www.deeplearningbook.org/)
