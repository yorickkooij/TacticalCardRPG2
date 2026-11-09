using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Xna.Framework;

namespace GameManagement
{
    public class AStar
    {
        float[,] grid;
        Point from, to;
        NodeHeap open = new NodeHeap();
        public Node firstnode, lastnode;
        public float pathCost;

        float average;
        public AStar(float[,] grid, Point start, Point end)
        {
            this.grid = grid;
            from = start;
            to = end;
            average = 1;
            open.Add(new Node(start, heuristic(start), 0, null));
            if (!Valid(start) || !Valid(end))
                return;
            if (grid[end.X, end.Y] < 0)
                return;
            calculateStep();
        }
        void calculateStep()
        {
            Node expand = open.GetNext;
            if (expand == null) return;
            if (expand.location == to)
            {
                Found(expand);
                return;
            }
            Point loc = expand.location;
            Point parentLoc = new Point(-1,-1);
            if (expand.Parent != null)
                parentLoc = expand.Parent.location;

            Point up = new Point(loc.X, loc.Y - 1), down = new Point(loc.X, loc.Y + 1), left = new Point(loc.X - 1, loc.Y), right = new Point(loc.X + 1, loc.Y);

            if (up != parentLoc && Valid(up))
                open.Add(new Node(up, heuristic(up), expand.cost + grid[up.X, up.Y], expand));
            if (down != parentLoc && Valid(down))
                open.Add(new Node(down, heuristic(down), expand.cost + grid[down.X, down.Y], expand));
            if (left != parentLoc && Valid(left))
                open.Add(new Node(left, heuristic(left), expand.cost + grid[left.X, left.Y], expand));
            if (right != parentLoc && Valid(right))
                open.Add(new Node(right, heuristic(right), expand.cost + grid[right.X, right.Y], expand));
            calculateStep();
        }

        bool Valid(Point p)
        {
            if (p.X > -1 && p.X < grid.GetLength(0) && p.Y > -1 && p.Y < grid.GetLength(1))
                return (grid[p.X, p.Y] > 0);
            return false;
        }
        void Found(Node n)
        {
            lastnode = n;
            firstnode = n;
            while (firstnode.Parent != null)
                firstnode = firstnode.Parent;
            pathCost = n.cost;
        }


        float heuristic(Point p)
        {
            return average * ManhattanDistance(p, to);
        }
        float ManhattanDistance(Point a, Point b)
        {
            return Math.Abs(a.X - b.X) + Math.Abs(a.Y - b.Y);
        }

        public class Node
        {
            public Point location;
            public float cost;
            public float heuristic;
            public Node Parent;
            public Node(Point loc,float heuristic, float cost, Node Parent)
            {
                this.location = loc;
                this.cost = cost;
                this.heuristic = heuristic;
                this.Parent = Parent;
            }

            public float estimate
            {
                get { return cost + heuristic; }
            }
        }

        private class NodeHeap
        {
            Node[] nodes = new Node[maxtries];
            int count = 0;
            int tries = 0;
            const int maxtries = 1000;

            public void Add(Node n)
            {
                count++;
                nodes[count-1] = n;
                HeapifyUp((count-1) / 2);
            }
            public Node GetNext
            {
                get
                {
                    tries++;
                    if (tries >= maxtries)
                        return null;

                    if (count == 0) return null;
                    Node result = nodes[0];
                    nodes[0] = nodes[count-1];
                    nodes[count-1] = null;
                    count--;
                    HeapifyDown(0);
                    return result;
                }
            }
            void HeapifyUp(int index)
            {
                if (nodes[index] == null) return;
                int smallestchild = Smallest(index * 2, index * 2 + 1);
                if (nodes[smallestchild] != null)
                {
                    if (nodes[smallestchild].estimate < nodes[index].estimate)
                    {
                        Swap(smallestchild, index);
                        if (index > 0)
                            HeapifyUp(index / 2);
                    }
                }
            }
            void HeapifyDown(int index)
            {
                if (nodes[index] == null) return;
                int smallestchild = Smallest(index * 2, index * 2 + 1);
                if (nodes[smallestchild] != null)
                {
                    if (nodes[smallestchild].estimate < nodes[index].estimate)
                    {
                        Swap(smallestchild, index);
                        HeapifyDown(smallestchild);
                    }
                }
            }
            void Swap(int one, int two)
            {
                Node saved = nodes[one];
                nodes[one] = nodes[two];
                nodes[two] = saved;
            }
            int Smallest(int one, int two)
            {
                if (one >= maxtries || two >= maxtries) return maxtries - 1;
                if (nodes[one] == null)
                    return two;
                if (nodes[two] == null)
                    return one;
                if (nodes[one].estimate < nodes[two].estimate)
                    return one;
                return two;
            }
            Node LeftChild(int index)
            {
                return nodes[2 * index];
            }
            Node RightChild(int index)
            {
                return nodes[index * 2 + 1];
            }
            Node Parent(int index)
            {
                return nodes[index / 2];
            }
        }
    }
}
