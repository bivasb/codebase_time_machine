class GitTimeline {
  constructor(containerId) {
    this.container = d3.select(`#${containerId}`);
    this.margin = { top: 20, right: 40, bottom: 60, left: 80 };
    this.data = [];
    this.tooltip = null;
    
    this.setupTooltip();
    this.setupChart();
  }

  setupTooltip() {
    this.tooltip = d3.select('body')
      .append('div')
      .attr('class', 'timeline-tooltip')
      .style('position', 'absolute')
      .style('background', 'rgba(0, 0, 0, 0.8)')
      .style('color', 'white')
      .style('padding', '8px 12px')
      .style('border-radius', '4px')
      .style('font-size', '12px')
      .style('pointer-events', 'none')
      .style('opacity', 0)
      .style('z-index', 1000);
  }

  setupChart() {
    const containerNode = this.container.node();
    if (!containerNode) return;

    this.width = containerNode.getBoundingClientRect().width - this.margin.left - this.margin.right;
    this.height = 300 - this.margin.top - this.margin.bottom;

    this.svg = this.container
      .append('svg')
      .attr('width', this.width + this.margin.left + this.margin.right)
      .attr('height', this.height + this.margin.top + this.margin.bottom);

    this.g = this.svg.append('g')
      .attr('transform', `translate(${this.margin.left},${this.margin.top})`);

    // Create scales
    this.xScale = d3.scaleTime().range([0, this.width]);
    this.yScale = d3.scaleLinear().range([this.height, 0]);
    this.colorScale = d3.scaleOrdinal(d3.schemeCategory10);

    // Create axes
    this.xAxis = d3.axisBottom(this.xScale)
      .tickFormat(d3.timeFormat('%b %d'));
    
    this.yAxis = d3.axisLeft(this.yScale)
      .tickFormat(d => `${d} files`);

    this.g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${this.height})`);

    this.g.append('g')
      .attr('class', 'y-axis');

    // Add axis labels
    this.g.append('text')
      .attr('class', 'axis-label')
      .attr('transform', 'rotate(-90)')
      .attr('y', 0 - this.margin.left)
      .attr('x', 0 - (this.height / 2))
      .attr('dy', '1em')
      .style('text-anchor', 'middle')
      .style('fill', '#6b7280')
      .style('font-size', '12px')
      .text('Files Changed');

    this.g.append('text')
      .attr('class', 'axis-label')
      .attr('transform', `translate(${this.width / 2}, ${this.height + this.margin.bottom - 10})`)
      .style('text-anchor', 'middle')
      .style('fill', '#6b7280')
      .style('font-size', '12px')
      .text('Timeline');
  }

  update(commits) {
    if (!commits || commits.length === 0) {
      this.showEmptyState();
      return;
    }

    this.data = commits
      .map(commit => ({
        ...commit,
        date: new Date(commit.date),
        filesChanged: commit.filesChanged || 0,
        impact: this.calculateImpact(commit)
      }))
      .sort((a, b) => a.date - b.date);

    this.updateScales();
    this.renderAxes();
    this.renderCommits();
    this.renderConnections();
  }

  calculateImpact(commit) {
    const insertions = commit.insertions || 0;
    const deletions = commit.deletions || 0;
    const files = commit.filesChanged || 0;
    
    // Normalize impact score (0-1)
    return Math.min(1, (insertions + deletions + files * 10) / 500);
  }

  updateScales() {
    const dateExtent = d3.extent(this.data, d => d.date);
    const filesExtent = d3.extent(this.data, d => d.filesChanged);
    
    this.xScale.domain(dateExtent);
    this.yScale.domain([0, Math.max(10, filesExtent[1])]);
    
    // Color by author
    const authors = [...new Set(this.data.map(d => d.author))];
    this.colorScale.domain(authors);
  }

  renderAxes() {
    this.g.select('.x-axis')
      .transition()
      .duration(750)
      .call(this.xAxis);

    this.g.select('.y-axis')
      .transition()
      .duration(750)
      .call(this.yAxis);
  }

  renderCommits() {
    const commits = this.g.selectAll('.commit-node')
      .data(this.data, d => d.hash);

    // Remove old commits
    commits.exit()
      .transition()
      .duration(300)
      .attr('r', 0)
      .remove();

    // Add new commits
    const newCommits = commits.enter()
      .append('circle')
      .attr('class', 'commit-node')
      .attr('cx', d => this.xScale(d.date))
      .attr('cy', d => this.yScale(d.filesChanged))
      .attr('r', 0)
      .style('fill', d => this.colorScale(d.author))
      .style('opacity', 0.8);

    // Update all commits
    newCommits.merge(commits)
      .on('mouseover', (event, d) => this.showTooltip(event, d))
      .on('mouseout', () => this.hideTooltip())
      .on('click', (event, d) => this.selectCommit(d))
      .transition()
      .duration(750)
      .attr('cx', d => this.xScale(d.date))
      .attr('cy', d => this.yScale(d.filesChanged))
      .attr('r', d => 3 + (d.impact * 5)); // Size based on impact
  }

  renderConnections() {
    const line = d3.line()
      .x(d => this.xScale(d.date))
      .y(d => this.yScale(d.filesChanged))
      .curve(d3.curveMonotoneX);

    const connection = this.g.selectAll('.commit-line')
      .data([this.data]);

    connection.enter()
      .append('path')
      .attr('class', 'commit-line')
      .style('fill', 'none')
      .style('stroke', '#e5e7eb')
      .style('stroke-width', 2)
      .style('opacity', 0.5)
      .merge(connection)
      .transition()
      .duration(750)
      .attr('d', line);
  }

  showTooltip(event, commit) {
    const formatDate = d3.timeFormat('%b %d, %Y at %I:%M %p');
    
    this.tooltip
      .html(`
        <div style="font-weight: bold; margin-bottom: 4px;">
          ${commit.shortHash} - ${commit.author}
        </div>
        <div style="margin-bottom: 4px;">
          ${commit.message}
        </div>
        <div style="font-size: 11px; opacity: 0.8;">
          ${formatDate(commit.date)}<br/>
          ${commit.filesChanged} files • +${commit.insertions || 0}/-${commit.deletions || 0}
        </div>
      `)
      .style('opacity', 1)
      .style('left', (event.pageX + 10) + 'px')
      .style('top', (event.pageY - 10) + 'px');
  }

  hideTooltip() {
    this.tooltip.style('opacity', 0);
  }

  selectCommit(commit) {
    // Highlight selected commit
    this.g.selectAll('.commit-node')
      .style('stroke', d => d.hash === commit.hash ? '#1d4ed8' : 'none')
      .style('stroke-width', d => d.hash === commit.hash ? 3 : 0);

    // Show commit modal with details
    window.showCommitModal(commit);
    console.log('Selected commit:', commit);
  }

  showEmptyState() {
    this.g.selectAll('*').remove();
    
    this.g.append('text')
      .attr('x', this.width / 2)
      .attr('y', this.height / 2)
      .attr('text-anchor', 'middle')
      .style('fill', '#9ca3af')
      .style('font-size', '14px')
      .text('No commit data available');
  }

  resize() {
    const containerNode = this.container.node();
    if (!containerNode) return;

    const newWidth = containerNode.getBoundingClientRect().width - this.margin.left - this.margin.right;
    
    if (newWidth !== this.width) {
      this.width = newWidth;
      this.xScale.range([0, this.width]);
      
      this.svg.attr('width', this.width + this.margin.left + this.margin.right);
      
      // Re-render with current data
      if (this.data.length > 0) {
        this.renderAxes();
        this.renderCommits();
        this.renderConnections();
      }
    }
  }
}

// Initialize timeline when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const timeline = new GitTimeline('timeline');
  
  // Connect to main app
  if (window.timeMachineApp) {
    window.timeMachineApp.setTimeline(timeline);
  }
  
  // Handle window resize
  window.addEventListener('resize', () => {
    timeline.resize();
  });
  
  // Expose timeline globally for debugging
  window.gitTimeline = timeline;
});